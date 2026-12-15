import { beforeEach, describe, expect, test, vi } from 'vitest';
import { api, ApiError } from '../../api/client';
import { PIECES } from '../../api/types';
import { content } from '../../test/fixtures';
import { addPiece, takeHome } from './pieceActions';

vi.mock('../../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/client')>();
  return { ...actual, api: { seal: vi.fn(), addPiece: vi.fn(), exportRepo: vi.fn() } };
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(api.seal).mockResolvedValue({ phase: 'act2.sealing' });
  vi.mocked(api.exportRepo).mockResolvedValue({ phase: 'act3.export' });
});

describe('addPiece', () => {
  test('the sandbox is the seal, around the blocks in their suggested order', async () => {
    await expect(addPiece('sandbox', content)).resolves.toBeUndefined();
    expect(api.seal).toHaveBeenCalledExactlyOnceWith(content.suggested_order);
    expect(api.addPiece).not.toHaveBeenCalled();
  });

  test.each(PIECES.filter((piece) => piece !== 'sandbox'))(
    'another piece is added to the running sandbox: %s',
    async (piece) => {
      await expect(addPiece(piece, content)).resolves.toBeUndefined();
      expect(api.addPiece).toHaveBeenCalledExactlyOnceWith(piece);
      expect(api.seal).not.toHaveBeenCalled();
    },
  );

  test('a seal refused because the session is elsewhere is quiet: the screen shows where it is', async () => {
    vi.mocked(api.seal).mockRejectedValue(
      new ApiError(409, 'This needs act2.build, and the session is in act2.sealing'),
    );
    await expect(addPiece('sandbox', content)).resolves.toBeUndefined();
  });

  test("any other failure of the seal is the caller's to tell", async () => {
    const down = new ApiError(502, 'The gateway did not answer');
    vi.mocked(api.seal).mockRejectedValue(down);
    await expect(addPiece('sandbox', content)).rejects.toBe(down);
    const lost = new TypeError('Failed to fetch');
    vi.mocked(api.seal).mockRejectedValue(lost);
    await expect(addPiece('sandbox', content)).rejects.toBe(lost);
  });

  test('a piece that failed is quiet: the session shows it failed, and why', async () => {
    vi.mocked(api.addPiece).mockRejectedValue(
      new ApiError(502, 'The tools piece failed: the gateway did not answer'),
    );
    await expect(addPiece('tools', content)).resolves.toBeUndefined();
  });

  test("any other refusal of a piece is the caller's to tell", async () => {
    const early = new ApiError(
      409,
      'A piece goes on in act2.run, and the session is in act2.sealing',
    );
    vi.mocked(api.addPiece).mockRejectedValue(early);
    await expect(addPiece('tools', content)).rejects.toBe(early);
    const lost = new TypeError('Failed to fetch');
    vi.mocked(api.addPiece).mockRejectedValue(lost);
    await expect(addPiece('tools', content)).rejects.toBe(lost);
  });
});

describe('takeHome', () => {
  test('asks for the take-home, and tells its caller of a refusal', async () => {
    await expect(takeHome()).resolves.toBeUndefined();
    expect(api.exportRepo).toHaveBeenCalledExactlyOnceWith();
    const refused = new ApiError(409, 'An export is running already');
    vi.mocked(api.exportRepo).mockRejectedValue(refused);
    await expect(takeHome()).rejects.toBe(refused);
  });
});
