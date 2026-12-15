import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { FakeEventSource } from '../test/fakeEventSource';
import { A_TUI } from './dockFixtures';
import { TuiView } from './TuiView';

// The page as JupyterLab serves it: under its proxy's prefix, which passes on only what is under
// it. The rest of the terminal's tests are the dock's (TechnicalDock.test.tsx).
const PAGE = 'http://127.0.0.1:8888/proxy/8070/';

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  fetchMock.mockImplementation(async (url) => {
    const body = String(url).endsWith('api/tui') ? A_TUI : {};
    return new Response(JSON.stringify(body), { status: 200 });
  });
  vi.stubGlobal('fetch', fetchMock);
  FakeEventSource.instances = [];
  vi.stubGlobal('EventSource', FakeEventSource);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

test("the terminal is asked for relative to the page, so that it stays under the proxy's prefix", async () => {
  render(<TuiView />);
  await vi.waitFor(() => expect(FakeEventSource.instances).toHaveLength(1));
  fireEvent.click(screen.getByRole('button', { name: 'Policy' }));
  fireEvent.click(screen.getByRole('button', { name: 'Sandbox' }));

  const asked = fetchMock.mock.calls.map(([url]) => String(url));
  expect(asked).toEqual(['./api/tui', './api/tui/key', './api/tui/home']);
  expect(FakeEventSource.instances[0].url).toBe('./api/tui/screen');
  for (const url of [...asked, FakeEventSource.instances[0].url]) {
    expect(new URL(url, PAGE).href).toBe(`${PAGE}${url.slice(2)}`);
  }
});
