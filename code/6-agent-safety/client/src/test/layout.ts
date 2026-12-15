import { onTestFinished, vi } from 'vitest';

// jsdom lays nothing out. This lays a chat's transcript out for the test that calls it, until that
// test finishes: 2000 px of messages, 500 px of them in sight, and each message the test names at
// its offset from the transcript's top, by the id its entry carries (data-message-id).
export function layOutTranscript(tops: Record<string, number>): void {
  const spies = [
    vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(2000),
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(500),
    vi
      .spyOn(HTMLElement.prototype, 'offsetTop', 'get')
      .mockImplementation(function (this: HTMLElement) {
        return tops[this.dataset.messageId ?? ''] ?? 0;
      }),
  ];
  onTestFinished(() => {
    for (const spy of spies) spy.mockRestore();
  });
}
