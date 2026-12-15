import { beforeEach, describe, expect, test, vi } from 'vitest';
import { api, ApiError } from '../../api/client';
import { PIECES } from '../../api/types';
import { pieceIn } from '../../test/fixtures';
import { addPiece, runAgain, takeHome } from './pieceActions';

vi.mock('../../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/client')>();
  return { ...actual, api: { seal: vi.fn(), addPiece: vi.fn(), exportRepo: vi.fn() } };
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(api.seal).mockResolvedValue(pieceIn('sandbox'));
  vi.mocked(api.exportRepo).mockResolvedValue({ phase: 'act3.export' });
});

describe('addPiece', () => {
  test('the sandbox is the seal, which the lab makes from room.py: it takes no body', async () => {
    await expect(addPiece('sandbox')).resolves.toBeUndefined();
    expect(api.seal).toHaveBeenCalledExactlyOnceWith();
    expect(api.addPiece).not.toHaveBeenCalled();
  });

  test.each(PIECES.filter((piece) => piece !== 'sandbox'))(
    'another piece is added to the running sandbox: %s',
    async (piece) => {
      await expect(addPiece(piece)).resolves.toBeUndefined();
      expect(api.addPiece).toHaveBeenCalledExactlyOnceWith(piece);
      expect(api.seal).not.toHaveBeenCalled();
    },
  );

  test('a seal refused because the session is elsewhere is quiet: the screen shows where it is', async () => {
    vi.mocked(api.seal).mockRejectedValue(
      new ApiError(409, 'This needs act2.build, and the session is in act2.sealing'),
    );
    await expect(addPiece('sandbox')).resolves.toBeUndefined();
  });

  test("any other failure of the seal is the caller's to tell", async () => {
    const down = new ApiError(502, 'The gateway did not answer');
    vi.mocked(api.seal).mockRejectedValue(down);
    await expect(addPiece('sandbox')).rejects.toBe(down);
    const lost = new TypeError('Failed to fetch');
    vi.mocked(api.seal).mockRejectedValue(lost);
    await expect(addPiece('sandbox')).rejects.toBe(lost);
  });

  test('a piece that failed is quiet: the session shows it failed, and why', async () => {
    vi.mocked(api.addPiece).mockRejectedValue(
      new ApiError(502, 'The "Tool rules" piece failed: the gateway did not answer'),
    );
    await expect(addPiece('tools')).resolves.toBeUndefined();
  });

  test("any other refusal of a piece is the caller's to tell", async () => {
    const early = new ApiError(
      409,
      'A piece goes on in act2.run, and the session is in act2.sealing',
    );
    vi.mocked(api.addPiece).mockRejectedValue(early);
    await expect(addPiece('tools')).rejects.toBe(early);
    const lost = new TypeError('Failed to fetch');
    vi.mocked(api.addPiece).mockRejectedValue(lost);
    await expect(addPiece('tools')).rejects.toBe(lost);
  });
});

describe('runAgain', () => {
  test.each(PIECES)('runs the code for a piece that is in again, the sandbox too: %s', async (piece) => {
    const reply = pieceIn(piece, { outcome: 'already' });
    vi.mocked(api.addPiece).mockResolvedValue(reply);
    // The lab's answer, for the button to say what came of it.
    await expect(runAgain(piece)).resolves.toBe(reply);
    expect(api.addPiece).toHaveBeenCalledExactlyOnceWith(piece);
    expect(api.seal).not.toHaveBeenCalled();
  });

  test('a run that failed is quiet: the panel shows why, and what was in stays in', async () => {
    vi.mocked(api.addPiece).mockRejectedValue(
      new ApiError(
        502,
        'The "Tool rules" piece failed: tools_policy() stopped with KeyError: \'endpoints\'\n\n' +
          'Tool rules: still in, as it was.',
      ),
    );
    await expect(runAgain('tools')).resolves.toBeNull();
  });

  test("any other refusal is the caller's to tell: a changed sandbox, or the lab busy", async () => {
    // The lab's own words (lab/pieces.py, CHANGED, which ends in FIXED).
    const fixed = new ApiError(
      409,
      "room.py's sandbox_policy() or sandbox_commands() now returns something other than what " +
        "the running sandbox was built from. A sandbox's file and process rules are fixed when " +
        'it starts, so they cannot be changed in place: empty the room with ' +
        '`python -m lab reset`, then add "Sandbox" again.',
    );
    vi.mocked(api.addPiece).mockRejectedValue(fixed);
    await expect(runAgain('sandbox')).rejects.toBe(fixed);
    const busy = new ApiError(409, 'The "Tool rules" piece is being added: wait for it to finish.');
    vi.mocked(api.addPiece).mockRejectedValue(busy);
    await expect(runAgain('provider')).rejects.toBe(busy);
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
