import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

// What main.tsx renders, told by its words: the app. The demo's dev-only preview of the booth
// room (?preview=room3d) is not in this client.
vi.mock('./App.tsx', () => ({ default: () => <p>The kiosk app</p> }));

// The page main.tsx starts in, at `address`, as the browser loads it.
async function load(address: string) {
  history.replaceState(null, '', address);
  document.body.innerHTML = '<div id="root"></div>';
  vi.resetModules();
  await import('./main.tsx');
}

const root = () => document.getElementById('root')!;

beforeEach(() => {
  vi.stubEnv('DEV', true);
});

afterEach(() => {
  vi.unstubAllEnvs();
  history.replaceState(null, '', '/');
});

describe('main', () => {
  test('renders the app', async () => {
    await load('/');
    await vi.waitFor(() => expect(root()).toHaveTextContent('The kiosk app'));
  });

  test('on the dev server, ?preview=room3d is the app too: there is no preview', async () => {
    await load('/?preview=room3d');
    await vi.waitFor(() => expect(root()).toHaveTextContent('The kiosk app'));
  });

  test('a build has no 3D room preview: ?preview=room3d is the app', async () => {
    vi.stubEnv('DEV', false);
    await load('/?preview=room3d');
    await vi.waitFor(() => expect(root()).toHaveTextContent('The kiosk app'));
    expect(root()).not.toHaveTextContent('The 3D room preview');
  });

  test('any other ?preview= is the app, on the dev server too', async () => {
    await load('/?preview=scene');
    await vi.waitFor(() => expect(root()).toHaveTextContent('The kiosk app'));
    expect(root()).not.toHaveTextContent('The 3D room preview');
  });
});
