import { render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { describe, expect, test } from 'vitest';
import { useFocusRest } from './useFocusRest';

// A button that goes with its line, as a host's Revoke does once the host is revoked.
function Leaving() {
  const button = useRef<HTMLButtonElement>(null);
  useFocusRest(button);
  return (
    <button ref={button} type="button">
      Revoke
    </button>
  );
}

// A resting place for the focus with the button in it while `there`, beside a field of the page.
function page(there: boolean) {
  return (
    <>
      <input aria-label="Your message" />
      <div role="group" aria-label="The panel" tabIndex={-1} data-focus-rest="">
        <ul>
          {there && (
            <li>
              <Leaving />
            </li>
          )}
        </ul>
      </div>
    </>
  );
}

describe('useFocusRest', () => {
  test('an element that goes with the focus on it hands the focus to the resting place round it', () => {
    const { rerender } = render(page(true));
    screen.getByRole('button', { name: 'Revoke' }).focus();
    rerender(page(false));
    expect(screen.getByRole('group', { name: 'The panel' })).toHaveFocus();
  });

  test('one that goes without the focus leaves the focus where it is', () => {
    const { rerender } = render(page(true));
    const field = screen.getByRole('textbox', { name: 'Your message' });
    field.focus();
    rerender(page(false));
    expect(field).toHaveFocus();
    // And with the focus on nothing, it stays on the page.
    rerender(page(true));
    field.blur();
    rerender(page(false));
    expect(document.body).toHaveFocus();
  });
});
