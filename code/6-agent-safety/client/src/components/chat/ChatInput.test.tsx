import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, test, vi } from 'vitest';
import { inTheLaunchersFrame } from '../../test/launcherFrame';
import { ChatInput } from './ChatInput';

// The input as the chat draws it where words can be typed. The rest of its tests are the chat's
// (LiveChat.test.tsx).
function show() {
  const onSend = vi.fn<(text: string) => Promise<boolean>>(async () => true);
  render(
    <ChatInput
      typing
      waits={null}
      placeholder="Ask your agent"
      long={false}
      busy={false}
      onSend={onSend}
      onStop={vi.fn(async () => true)}
      asks={createRef()}
    />,
  );
  return { onSend, box: screen.getByRole('textbox', { name: 'Your message' }) };
}

describe('ChatInput', () => {
  test("is no form, which the launcher's frame would not submit: Send is a plain button", () => {
    show();
    expect(document.querySelector('form')).toBeNull();
    expect(screen.getByRole('button', { name: 'Send' })).toHaveAttribute('type', 'button');
  });

  test("Enter in the box sends what was typed, in the launcher's frame", async () => {
    inTheLaunchersFrame();
    const { onSend, box } = show();
    await userEvent.type(box, 'What is the weather in Berlin?{Enter}');
    expect(onSend).toHaveBeenCalledExactlyOnceWith('What is the weather in Berlin?');
  });

  test("so does Send, in the launcher's frame", async () => {
    inTheLaunchersFrame();
    const { onSend, box } = show();
    await userEvent.type(box, 'And tomorrow?');
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(onSend).toHaveBeenCalledExactlyOnceWith('And tomorrow?');
  });

  test('an Enter that takes the word an input method is composing sends nothing', async () => {
    const { onSend, box } = show();
    await userEvent.type(box, 'konnichiwa');
    fireEvent.keyDown(box, { key: 'Enter', keyCode: 229, isComposing: true });
    // Safari's, which says so by the key's code alone.
    fireEvent.keyDown(box, { key: 'Enter', keyCode: 229 });
    expect(onSend).not.toHaveBeenCalled();
    expect(box).toHaveValue('konnichiwa');
  });

  test('Enter held down sends once: its repeats, while the message is on its way, send nothing', async () => {
    const { onSend, box } = show();
    // The web app has not answered yet: the words are still in the box.
    onSend.mockReturnValue(new Promise<boolean>(() => {}));
    await userEvent.type(box, 'Go on.{Enter>5/}');
    expect(onSend).toHaveBeenCalledExactlyOnceWith('Go on.');
  });
});
