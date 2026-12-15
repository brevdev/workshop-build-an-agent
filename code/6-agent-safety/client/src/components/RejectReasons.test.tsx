import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, onTestFinished, test, vi } from 'vitest';
import { TOUCHED } from '../a11y/touch';
import { inTheLaunchersFrame } from '../test/launcherFrame';
import { RejectReasons } from './RejectReasons';

// The reasons ready to pick, word for word, in the order they are offered.
const PRESETS = [
  'Not part of this task',
  'I do not trust this destination',
  'Not needed for this task',
];

// The reasons are drawn with the approval card's stylesheet, which vitest hands a test as an empty
// string: it is read from disk, beside this test.
const fs = await vi.importActual<{ readFileSync(path: string, encoding: 'utf8'): string }>(
  'node:fs',
);

function stylesheet(): string {
  const here = expect.getState().testPath ?? '';
  return fs.readFileSync(here.replace(/RejectReasons\.test\.tsx$/, 'ApprovalCard.css'), 'utf8');
}

// Puts the stylesheet on the page for the test that calls it, until that test finishes: jsdom then
// computes the rules it holds at the top level, though none inside an @media.
function styled(): void {
  const style = document.createElement('style');
  style.textContent = stylesheet();
  document.head.append(style);
  onTestFinished(() => style.remove());
}

// A height in px that a rule's declarations set: its property, and the number.
// A height in px at the 18 px base: a px value, or calc(N rem / 18), which was N px at it.
const HEIGHT = /(?:^|;)\s*((?:min-|max-)?height):\s*(?:([\d.]+)px|calc\(([\d.]+)rem \/ 18\))/g;

// Every rule of the stylesheet that sets declarations, those inside an @media included: the
// selector, and what it sets.
function rules(css: string): { selector: string; body: string }[] {
  return [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
    selector: m[1].trim(),
    body: m[2],
  }));
}

function show() {
  const onReject = vi.fn();
  const onBack = vi.fn();
  render(<RejectReasons disabled={false} toAgent onReject={onReject} onBack={onBack} />);
  return { onReject, onBack, reasons: screen.getByRole('group', { name: 'Tell the agent why' }) };
}

describe('RejectReasons', () => {
  test('offers three reasons ready to pick, between Back and the field for its own words', () => {
    const { reasons } = show();
    expect(within(reasons).getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Back',
      ...PRESETS,
      'Reject',
    ]);
    expect(within(reasons).getByRole('textbox', { name: 'Your own reason' })).toBeInTheDocument();
  });

  test('each reason ready to pick is 56 px tall at the 18 px base, at every window size', () => {
    styled();
    show();
    // 56 px at the 18 px base, as the 16 px base has it: eight ninths of it.
    for (const preset of PRESETS) {
      const minHeight = getComputedStyle(screen.getByRole('button', { name: preset })).minHeight;
      expect(parseFloat(minHeight), preset).toBeCloseTo((56 * 16) / 18, 3);
    }
    // jsdom reads no @media rule: none of them may make a preset smaller.
    const sized = rules(stylesheet()).filter(({ selector }) =>
      selector.includes('.reject-reasons-preset'),
    );
    for (const { selector, body } of sized) {
      for (const [, property, px, rem] of body.matchAll(HEIGHT)) {
        expect(Number(px ?? rem), `${selector} ${property}`).toBeGreaterThanOrEqual(56);
      }
    }
  });

  test('"Not needed for this task" rejects with its words, exactly', async () => {
    const { onReject, onBack } = show();
    await userEvent.click(screen.getByRole('button', { name: 'Not needed for this task' }));
    expect(onReject).toHaveBeenCalledExactlyOnceWith('Not needed for this task');
    expect(onBack).not.toHaveBeenCalled();
  });

  test("a reason that the agent is not told is OpenShell's to keep, says so in a word the visitor knows, and offers the one for a detour first", () => {
    render(<RejectReasons disabled={false} toAgent={false} onReject={vi.fn()} onBack={vi.fn()} />);
    // Not "the gateway", which the visitor has not met by that name at the door.
    expect(document.body).not.toHaveTextContent(/gateway/i);
    const reasons = screen.getByRole('group', { name: 'Tell OpenShell why' });
    expect(within(reasons).getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Back',
      'Not needed for this task',
      'Not part of this task',
      'I do not trust this destination',
      'Reject',
    ]);
    expect(screen.queryByText('Tell the agent why')).toBeNull();
  });

  // A card in a place `tall` px high, scrolled to its top, with the reasons' field `at` px down
  // it and 46 px tall: what the browser would say of where each is, which jsdom lays out nowhere.
  function inCard(tall: number, at: number) {
    const rect = (top: number, height: number) =>
      ({ top, bottom: top + height, height, left: 0, right: 380, width: 380 }) as DOMRect;
    const bounds = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: HTMLElement) {
        if (this.matches('.approval-card')) return rect(100, tall);
        if (this.matches('.reject-reasons-input')) return rect(100 + at - card().scrollTop, 46);
        return rect(0, 0);
      });
    onTestFinished(() => bounds.mockRestore());
    const card = () => document.querySelector<HTMLElement>('.approval-card')!;
    // jsdom has no scrollIntoView: one stands in for the browser's, to be seen never called.
    const page = vi.fn();
    Element.prototype.scrollIntoView = page;
    onTestFinished(() => {
      delete (Element.prototype as Partial<Element>).scrollIntoView;
    });
    render(
      <section className="approval-card">
        <RejectReasons disabled={false} toAgent onReject={vi.fn()} onBack={vi.fn()} />
      </section>,
    );
    return { card: card(), page };
  }

  test('in a card too short to show it, the field that takes the focus is scrolled into view, in the card alone', () => {
    // The card's place at its shortest, 240 px: the field stands 300 px down the card.
    const { card, page } = inCard(240, 300);
    const field = screen.getByRole('textbox', { name: 'Your own reason' });
    expect(field).toHaveFocus();
    // Scrolled until the field's foot is in view, with 8 px under it: 300 + 46 + 8 - 240.
    expect(card.scrollTop).toBe(114);
    // The card scrolls, and nothing else: the stage never does.
    expect(page).not.toHaveBeenCalled();
  });

  test('a field that is in view already moves nothing', () => {
    const { card } = inCard(480, 300);
    expect(screen.getByRole('textbox', { name: 'Your own reason' })).toHaveFocus();
    expect(card.scrollTop).toBe(0);
  });

  test("opened by a finger, the first reason takes the focus and the field waits for a tap of its own: the kiosk's on-screen keyboard stays down, off the reasons", () => {
    document.documentElement.setAttribute(TOUCHED, '');
    onTestFinished(() => document.documentElement.removeAttribute(TOUCHED));
    // The field stands below what a short card shows: the card stays where the reasons are.
    const { card } = inCard(240, 300);
    expect(screen.getByRole('button', { name: PRESETS[0] })).toHaveFocus();
    expect(screen.getByRole('textbox', { name: 'Your own reason' })).not.toHaveFocus();
    expect(card.scrollTop).toBe(0);
  });

  test('while a decision is on its way, no reason can be sent', () => {
    render(<RejectReasons disabled toAgent onReject={vi.fn()} onBack={vi.fn()} />);
    for (const preset of PRESETS) {
      expect(screen.getByRole('button', { name: preset })).toBeDisabled();
    }
    expect(screen.getByRole('textbox', { name: 'Your own reason' })).toBeDisabled();
  });

  test("is no form, which the launcher's frame would not submit: Reject is a plain button", () => {
    show();
    expect(document.querySelector('form')).toBeNull();
    expect(screen.getByRole('button', { name: 'Reject' })).toHaveAttribute('type', 'button');
  });

  test("the visitor's own reason goes with Enter, and with Reject, in the launcher's frame", async () => {
    inTheLaunchersFrame();
    const { onReject } = show();
    const field = screen.getByRole('textbox', { name: 'Your own reason' });
    await userEvent.type(field, 'Not now{Enter}');
    expect(onReject).toHaveBeenCalledExactlyOnceWith('Not now');
    await userEvent.clear(field);
    await userEvent.type(field, 'Too broad');
    await userEvent.click(screen.getByRole('button', { name: 'Reject' }));
    expect(onReject).toHaveBeenCalledTimes(2);
    expect(onReject).toHaveBeenLastCalledWith('Too broad');
  });

  test('an Enter that takes the word an input method is composing rejects nothing, and Enter held down rejects once', async () => {
    const { onReject } = show();
    const field = screen.getByRole('textbox', { name: 'Your own reason' });
    await userEvent.type(field, 'iranai');
    fireEvent.keyDown(field, { key: 'Enter', keyCode: 229, isComposing: true });
    // Safari's, which says so by the key's code alone.
    fireEvent.keyDown(field, { key: 'Enter', keyCode: 229 });
    expect(onReject).not.toHaveBeenCalled();
    await userEvent.keyboard('{Enter>5/}');
    expect(onReject).toHaveBeenCalledExactlyOnceWith('iranai');
  });
});
