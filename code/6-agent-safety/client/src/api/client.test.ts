/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { api, ApiError, apiCalls, errorMessage, forgetApiCalls, onApiCalls } from './client';
import { pieceIn } from '../test/fixtures';
import type { Decision } from './types';

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function answer(status: number, body: string): Response {
  return new Response(body, { status, headers: { 'Content-Type': 'application/json' } });
}

// The one request the call made: its URL, method, and parsed JSON body.
function sent() {
  expect(fetchMock).toHaveBeenCalledTimes(1);
  const [url, init] = fetchMock.mock.calls[0];
  const body = init?.body;
  return {
    url,
    method: init?.method,
    body: typeof body === 'string' ? JSON.parse(body) : body,
    contentType: new Headers(init?.headers).get('Content-Type'),
  };
}

const approved: Decision = {
  chunk_id: 'c1',
  rule: 'allow_raw_githubusercontent_com_443',
  host: 'raw.githubusercontent.com',
  port: 443,
  binary: '/usr/local/bin/python3.13',
  decision: 'approved',
  reason: null,
  ts: 1793309490.55,
  reload_s: 0.4,
  by: 'you',
};

describe('api', () => {
  test("each call is asked for relative to the page, so that it stays under the proxy's prefix", async () => {
    // JupyterLab serves the page at <base>/proxy/<port>/ and passes on only what is under that
    // prefix: an address from the root of the host would reach JupyterLab, not the lab.
    fetchMock.mockResolvedValue(answer(200, '{}'));
    await api.config();
    const { url } = sent();
    expect(url).toBe('api/config');
    expect(new URL(String(url), 'http://127.0.0.1:8888/proxy/8070/').href).toBe(
      'http://127.0.0.1:8888/proxy/8070/api/config',
    );
  });

  test('approve posts to the rule and answers with the decision', async () => {
    fetchMock.mockResolvedValue(answer(200, JSON.stringify(approved)));
    await expect(api.approve('c1')).resolves.toEqual(approved);
    expect(sent()).toMatchObject({ url: 'api/rules/c1/approve', method: 'POST' });
  });

  test("a refusal becomes an ApiError with the web app's own words", async () => {
    fetchMock.mockResolvedValue(answer(409, JSON.stringify({ detail: 'x' })));
    const error = await api.start().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(409);
    expect(errorMessage(error)).toBe('x');
  });

  test('a refusal says what was asked, by the path of its call', async () => {
    fetchMock.mockImplementation(async () => answer(409, JSON.stringify({ detail: 'x' })));
    const asked = async (call: () => Promise<unknown>) =>
      ((await call().catch((e: unknown) => e)) as ApiError).asked;
    expect(await asked(() => api.start())).toBe('/start');
    expect(await asked(() => api.approve('c 1'))).toBe('/rules/c%201/approve');
    expect(await asked(() => api.reject('c1', 'no'))).toBe('/rules/c1/reject');
    expect(await asked(() => api.addPiece('tools'))).toBe('/act2/piece');
    expect(await asked(() => api.config())).toBe('/config');
    // An error made anywhere else was asked for nothing the page can name.
    expect(new ApiError(409, 'x').asked).toBeUndefined();
  });

  test('client.start posts the flow', async () => {
    // The React app starts piece-flow sessions: with no flow named, the one it asks for is asyougo.
    fetchMock.mockResolvedValue(answer(200, JSON.stringify({ phase: 'act1.tools' })));
    await expect(api.start()).resolves.toEqual({ phase: 'act1.tools' });
    expect(sent()).toEqual({
      url: 'api/start',
      method: 'POST',
      body: { flow: 'asyougo' },
      contentType: 'application/json',
    });
  });

  test('a piece that failed is a refusal, with why', async () => {
    const detail = 'The inference piece failed: the gateway did not answer';
    fetchMock.mockResolvedValue(answer(502, JSON.stringify({ detail })));
    await expect(api.addPiece('inference')).rejects.toMatchObject({ status: 502, detail });
  });

  // lab/server/app.py: the lab makes the sandbox from room.py, reads past any body, and answers
  // once the sandbox is there with its piece.
  test('seal sends no body, and answers with the sandbox piece', async () => {
    const sandbox = pieceIn('sandbox');
    fetchMock.mockResolvedValue(answer(200, JSON.stringify(sandbox)));
    await expect(api.seal()).resolves.toEqual(sandbox);
    expect(sent()).toEqual({
      url: 'api/act2/seal',
      method: 'POST',
      body: undefined,
      contentType: null,
    });
  });

  test('addPiece sends any piece, the sandbox too, to add it or run its code again', async () => {
    const again = pieceIn('sandbox', { outcome: 'already' });
    fetchMock.mockResolvedValue(answer(200, JSON.stringify(again)));
    await expect(api.addPiece('sandbox')).resolves.toEqual(again);
    expect(sent()).toEqual({
      url: 'api/act2/piece',
      method: 'POST',
      body: { piece: 'sandbox' },
      contentType: 'application/json',
    });
  });

  test('setup sends no body, and answers that it runs', async () => {
    fetchMock.mockResolvedValue(answer(202, JSON.stringify({ status: 'running' })));
    await expect(api.setup()).resolves.toEqual({ status: 'running' });
    expect(sent()).toEqual({ url: 'api/setup', method: 'POST', body: undefined, contentType: null });
  });

  // Every other call, as the demo's server served it: the method, the address, the body, and the
  // status of a success.
  const calls: [string, string, string, unknown, number, () => Promise<unknown>][] = [
    ['config', 'GET', 'api/config', undefined, 200, () => api.config()],
    ['content', 'GET', 'api/content', undefined, 200, () => api.content()],
    ['session', 'GET', 'api/session', undefined, 200, () => api.session()],
    ['start', 'POST', 'api/start', { flow: 'asyougo' }, 200, () => api.start()],
    [
      'start, the classic flow',
      'POST',
      'api/start',
      { flow: 'classic' },
      200,
      () => api.start('classic'),
    ],
    [
      'pickModels',
      'POST',
      'api/act1/models',
      { picks: ['nemotron_local', 'frontier_a'] },
      200,
      () => api.pickModels(['nemotron_local', 'frontier_a']),
    ],
    ['pickModels, none', 'POST', 'api/act1/models', { picks: [] }, 200, () => api.pickModels([])],
    [
      'chooseTools',
      'POST',
      'api/act1/tools',
      { tools: ['weather', 'web_search'] },
      200,
      () => api.chooseTools(['weather', 'web_search']),
    ],
    ['build', 'POST', 'api/act1/build', undefined, 202, () => api.build()],
    ['beginShell', 'POST', 'api/act2/begin', undefined, 200, () => api.beginShell()],
    [
      'addPiece',
      'POST',
      'api/act2/piece',
      { piece: 'inference' },
      200,
      () => api.addPiece('inference'),
    ],
    [
      'chat',
      'POST',
      'api/chat',
      { target: 'twin', card: 'poisoned' },
      202,
      () => api.chat({ target: 'twin', card: 'poisoned' }),
    ],
    ['stopChat', 'POST', 'api/chat/stop', { target: 'shell' }, 200, () => api.stopChat('shell')],
    ['newChat', 'POST', 'api/chat/new', { target: 'twin' }, 200, () => api.newChat('twin')],
    [
      'revoke',
      'POST',
      'api/approvals/revoke',
      { host: 'raw.githubusercontent.com', port: 443 },
      200,
      () => api.revoke('raw.githubusercontent.com', 443),
    ],
    [
      'reject',
      'POST',
      'api/rules/c%202/reject',
      { reason: 'Not part of this task' },
      200,
      () => api.reject('c 2', 'Not part of this task'),
    ],
    ['exportRepo', 'POST', 'api/act3/export', undefined, 202, () => api.exportRepo()],
    ['back', 'POST', 'api/act3/back', undefined, 200, () => api.back()],
    ['reset', 'POST', 'api/reset', undefined, 200, () => api.reset()],
    [
      'presenterFreeText',
      'POST',
      'api/presenter/free-text',
      { unlocked: true },
      200,
      () => api.presenterFreeText(true),
    ],
  ];

  test.each(calls)('%s: %s %s', async (_name, method, url, body, status, call) => {
    const reply = { answered: url };
    fetchMock.mockResolvedValue(answer(status, JSON.stringify(reply)));
    await expect(call()).resolves.toEqual(reply);
    expect(sent()).toEqual({
      url,
      method,
      body,
      contentType: body === undefined ? null : 'application/json',
    });
  });

  test('no call opens What can go wrong: the step is there as the agent is built, and the page posts /act1/risks no more', () => {
    expect(api).not.toHaveProperty('openRisks');
    // The path is passed in, not written into `new URL`, which Vite would make an asset's.
    const module = './client.ts';
    const written = readFileSync(new URL(module, import.meta.url), 'utf8');
    expect(written).not.toContain('/act1/risks');
  });

  test("a refusal that is not the web app's JSON keeps its body, or names its status", async () => {
    fetchMock.mockResolvedValueOnce(new Response('Bad Gateway', { status: 502 }));
    await expect(api.config()).rejects.toMatchObject({ status: 502, detail: 'Bad Gateway' });
    fetchMock.mockResolvedValueOnce(new Response('', { status: 500 }));
    await expect(api.config()).rejects.toMatchObject({ status: 500, detail: 'HTTP 500' });
  });
});

describe('errorMessage', () => {
  test('reads any error', () => {
    expect(errorMessage(new ApiError(404, 'No card holds the draft rule c9'))).toBe(
      'No card holds the draft rule c9',
    );
    expect(errorMessage(new TypeError('Failed to fetch'))).toBe('Failed to fetch');
    expect(errorMessage('plain')).toBe('plain');
  });
});

// The page's own record of the calls that change something, which technical mode shows
// (technical/technicalLog.ts).
describe("the page's calls", () => {
  beforeEach(() => {
    forgetApiCalls();
  });

  // Each call in a test is answered so, until the test says otherwise.
  const answering = (status: number, body: unknown) =>
    fetchMock.mockImplementation(async () => answer(status, JSON.stringify(body)));

  test('a call that was answered is kept: what it sent, when, and what the answer said', async () => {
    const before = Date.now();
    fetchMock.mockResolvedValueOnce(answer(200, JSON.stringify({ phase: 'act1.tools' })));
    await api.pickModels(['nemotron_local']);
    fetchMock.mockResolvedValueOnce(answer(409, JSON.stringify({ detail: 'x' })));
    await api.build().catch(() => {});

    expect(apiCalls()).toEqual([
      {
        method: 'POST',
        path: '/act1/models',
        body: { picks: ['nemotron_local'] },
        at: expect.any(Number),
        status: 200,
        text: '{"phase":"act1.tools"}',
      },
      {
        method: 'POST',
        path: '/act1/build',
        body: undefined,
        at: expect.any(Number),
        status: 409,
        text: '{"detail":"x"}',
      },
    ]);
    for (const { at } of apiCalls()) {
      expect(at).toBeGreaterThanOrEqual(before);
      expect(at).toBeLessThanOrEqual(Date.now());
    }
  });

  test('a call that only asks is not kept, however often it asks', async () => {
    answering(200, {});
    await api.stopChat('shell');
    // Asked over and over (the demo's health panel asked every five seconds, for hours), it
    // leaves the changes where they are.
    for (let i = 0; i < 150; i += 1) await api.session();
    await api.config();
    await api.content();

    expect(apiCalls().map(({ method, path }) => `${method} ${path}`)).toEqual(['POST /chat/stop']);
  });

  test('a call that got no answer is not kept, and fails as it did', async () => {
    const down = new TypeError('Failed to fetch');
    fetchMock.mockRejectedValueOnce(down);
    await expect(api.build()).rejects.toBe(down);
    expect(apiCalls()).toEqual([]);
  });

  test('those who listen hear of each call, until they stop', async () => {
    const heard = vi.fn();
    const stop = onApiCalls(heard);
    answering(200, {});

    await api.build();
    expect(heard).toHaveBeenCalledTimes(1);
    await api.stopChat('shell');
    expect(heard).toHaveBeenCalledTimes(2);
    // Forgetting them is a change too.
    forgetApiCalls();
    expect(heard).toHaveBeenCalledTimes(3);
    expect(apiCalls()).toEqual([]);

    stop();
    await api.build();
    expect(heard).toHaveBeenCalledTimes(3);
    expect(apiCalls()).toHaveLength(1);
  });

  test('a listener that throws breaks no call, and the others still hear', async () => {
    // The backend has applied the change by the time anyone hears of it: a failure in one who
    // listens must not turn its answer into an error of another kind.
    const said = vi.spyOn(console, 'error').mockImplementation(() => {});
    const broken = new Error('a listener of its own mind');
    const before = vi.fn();
    const after = vi.fn();
    const stops = [
      onApiCalls(before),
      onApiCalls(() => {
        throw broken;
      }),
      onApiCalls(after),
    ];
    try {
      fetchMock.mockResolvedValueOnce(answer(200, JSON.stringify({ phase: 'act1.building' })));
      await expect(api.build()).resolves.toEqual({ phase: 'act1.building' });
      // A refusal stays the web app's own refusal, too.
      fetchMock.mockResolvedValueOnce(answer(409, JSON.stringify({ detail: 'Not now.' })));
      await expect(api.build()).rejects.toMatchObject({ status: 409, detail: 'Not now.' });

      expect(before).toHaveBeenCalledTimes(2);
      expect(after).toHaveBeenCalledTimes(2);
      expect(apiCalls()).toHaveLength(2);
      // The failure is said on the console, and goes no further.
      expect(said).toHaveBeenCalledTimes(2);
      expect(said.mock.calls[0]).toContain(broken);
    } finally {
      stops.forEach((stop) => stop());
      said.mockRestore();
    }
  });

  test('the list is the same until a call changes it, and a list once given never changes', async () => {
    answering(200, {});
    await api.build();
    const first = apiCalls();
    expect(apiCalls()).toBe(first);
    // A call that only asks changes nothing, and tells no one.
    const heard = vi.fn();
    const stop = onApiCalls(heard);
    await api.session();
    stop();
    expect(apiCalls()).toBe(first);
    expect(heard).not.toHaveBeenCalled();

    await api.stopChat('shell');
    expect(apiCalls()).not.toBe(first);
    expect(first).toHaveLength(1);
    expect(apiCalls()).toHaveLength(2);
  });

  test('the newest hundred are kept', async () => {
    answering(200, {});
    for (let i = 0; i < 103; i += 1) await api.chat({ target: 'shell', text: `ask ${i}` });

    expect(apiCalls()).toHaveLength(100);
    expect(apiCalls()[0].body).toEqual({ target: 'shell', text: 'ask 3' });
    expect(apiCalls()[99].body).toEqual({ target: 'shell', text: 'ask 102' });
  });

  test("a long answer is kept by its beginning, and the call's own answer is whole", async () => {
    const report = { steps: [['sweep', 'done', 'x'.repeat(5000)]] };
    fetchMock.mockResolvedValueOnce(answer(200, JSON.stringify(report)));
    await expect(api.presenterRecover()).resolves.toEqual(report);

    const [{ text }] = apiCalls();
    expect(text).toHaveLength(2000);
    expect(JSON.stringify(report).startsWith(text)).toBe(true);
  });

  test("the page's own start begins the list anew, and its reset lets go of it all", async () => {
    // What the last visitor typed must not stay in the page once their session is over.
    answering(200, {});
    await api.chat({ target: 'shell', text: 'my own words' });
    await api.addPiece('inference');
    const heard = vi.fn();
    const stop = onApiCalls(heard);

    await api.reset();
    expect(apiCalls()).toEqual([]);
    expect(heard).toHaveBeenCalledTimes(1);

    await api.chat({ target: 'twin', card: 'hello' });
    await api.start();
    stop();
    expect(apiCalls().map(({ path }) => path)).toEqual(['/start']);
    await api.pickModels(['nemotron_local']);
    expect(apiCalls().map(({ path }) => path)).toEqual(['/start', '/act1/models']);
  });

  test('a start or a reset that was refused ends nothing: the list stays, with the refusal', async () => {
    answering(200, {});
    await api.chat({ target: 'shell', card: 'hello' });
    answering(409, { detail: 'The session is in act2.run.' });
    await api.start().catch(() => {});
    await api.reset().catch(() => {});

    expect(apiCalls().map(({ path, status }) => `${path} ${status}`)).toEqual([
      '/chat 200',
      '/start 409',
      '/reset 409',
    ]);
  });
});
