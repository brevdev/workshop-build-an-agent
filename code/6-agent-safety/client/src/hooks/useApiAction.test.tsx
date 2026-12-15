import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { ApiError } from '../api/client';
import {
  CurrentSessionContext,
  PushNoticeContext,
  forgetTold,
  toldVisitors,
  useApiAction,
} from './useApiAction';

function withNotices(pushNotice: (text: string, level: string) => void) {
  return ({ children }: { children: ReactNode }) => (
    <PushNoticeContext value={pushNotice}>{children}</PushNoticeContext>
  );
}

// The notices, and the session the stream shows as it is at each moment.
function withSession(
  pushNotice: (text: string, level: string) => void,
  currentSession: () => string | null,
) {
  return ({ children }: { children: ReactNode }) => (
    <CurrentSessionContext value={currentSession}>
      <PushNoticeContext value={pushNotice}>{children}</PushNoticeContext>
    </CurrentSessionContext>
  );
}

beforeEach(() => forgetTold());

describe('useApiAction', () => {
  test('done turns true once a call succeeds, and stays true', async () => {
    const { result } = renderHook(() => useApiAction());
    expect(result.current.done).toBe(false);
    let succeeded = false;
    await act(async () => {
      succeeded = await result.current.run(() => Promise.resolve({ phase: 'act1.tools' }));
    });
    expect(succeeded).toBe(true);
    expect(result.current).toMatchObject({ done: true, busy: false });
  });

  test('takes one call at a time: a second run while the first is out is not made', async () => {
    const { result } = renderHook(() => useApiAction());
    let answer: () => void = () => {};
    const call = vi.fn(() => new Promise<void>((resolve) => (answer = resolve)));
    let second: Promise<boolean> = Promise.resolve(true);
    // Both in one act, before the hook renders again: as two clicks in one tick land.
    act(() => {
      void result.current.run(call);
      second = result.current.run(call);
    });
    expect(call).toHaveBeenCalledTimes(1);
    expect(await second).toBe(false);
    expect(result.current.busy).toBe(true);
    await act(async () => answer());
    expect(result.current).toMatchObject({ busy: false, done: true });
  });

  test('a refused call leaves done false and says why', async () => {
    const pushNotice = vi.fn();
    const { result } = renderHook(() => useApiAction(), { wrapper: withNotices(pushNotice) });
    let succeeded = true;
    await act(async () => {
      succeeded = await result.current.run(() =>
        Promise.reject(new ApiError(409, 'An export is running already')),
      );
    });
    expect(succeeded).toBe(false);
    expect(result.current).toMatchObject({ done: false, busy: false });
    expect(pushNotice).toHaveBeenCalledWith('An export is running already', 'error');
  });

  test('a refusal that answers once the session it was made in is gone says nothing', async () => {
    // A pick that waited on the hub over a reset: the web app refuses it, but the next attendee's
    // session has come in meanwhile, and the refusal is not theirs to read.
    const pushNotice = vi.fn();
    let session = 'the-last-attendee';
    const { result } = renderHook(() => useApiAction(), {
      wrapper: withSession(pushNotice, () => session),
    });
    let refuse: (error: Error) => void = () => {};
    let succeeded: Promise<boolean> = Promise.resolve(true);
    act(() => {
      succeeded = result.current.run(() => new Promise((_, reject) => (refuse = reject)));
    });
    session = 'the-next-attendee';
    await act(async () => refuse(new ApiError(409, 'The kiosk was reset while this waited')));
    expect(await succeeded).toBe(false);
    expect(result.current).toMatchObject({ done: false, busy: false });
    expect(pushNotice).not.toHaveBeenCalled();
    // A refusal in the session the call was made in says why, as ever.
    await act(async () => {
      await result.current.run(() => Promise.reject(new ApiError(409, 'Not in this phase')));
    });
    expect(pushNotice).toHaveBeenCalledExactlyOnceWith('Not in this phase', 'error');
  });

  test("a refusal is pushed in the lab's own words, with what the learner is told in their place", async () => {
    const pushNotice = vi.fn();
    const { result } = renderHook(() => useApiAction(), { wrapper: withNotices(pushNotice) });
    // An answer at the door that OpenShell did not take (lab/server/engine.py, DoorFailed).
    const failed = 'The answer at the door failed: Error: chunk not found';
    const asked = '/rules/097cc892-1332-4c1e-9d3a-51f0c2a7be10/approve';
    expect(toldVisitors(failed)).toBeUndefined();
    await act(async () => {
      await result.current.run(() => Promise.reject(new ApiError(502, failed, asked)));
    });
    // The notice is the lab's sentence, which technical mode shows as it is.
    expect(pushNotice).toHaveBeenCalledExactlyOnceWith(failed, 'error');
    // What stands for it everywhere else: by what was asked, and then why, in the lab's words.
    expect(toldVisitors(failed)).toBe('Your decision did not go through.\nError: chunk not found');
    // By its kind alone, when the page cannot say what was asked.
    const past =
      'Adding a piece goes on in act2.build or act2.run, and the session is in act3.export.';
    await act(async () => {
      await result.current.run(() => Promise.reject(new ApiError(409, past)));
    });
    expect(toldVisitors(past)).toBe('That step is already behind you.');
    // With no answer at all, the browser's words are pushed, and a plain line stands for them.
    await act(async () => {
      await result.current.run(() => Promise.reject(new TypeError('Failed to fetch')));
    });
    expect(pushNotice).toHaveBeenLastCalledWith('Failed to fetch', 'error');
    expect(toldVisitors('Failed to fetch')).toBe('The lab did not answer. Try again in a moment.');
  });

  test('two asks refused with one sentence each keep their own line, and a notice on show keeps the words it came with', async () => {
    // The stream shows a repeated error once: the notice on show is the first refusal's, and
    // what is refused in the same words after it must not change what it says. The lab refuses
    // every change in these words while the room is being emptied (engine.py, Busy).
    const resetting = 'The room is being emptied: wait for it to finish.';
    const clock = vi.spyOn(Date, 'now');
    const { result } = renderHook(() => useApiAction(), { wrapper: withNotices(vi.fn()) });
    const refusedAt = async (at: number, asked: string) => {
      clock.mockReturnValue(at);
      await act(async () => {
        await result.current.run(() => Promise.reject(new ApiError(409, resetting, asked)));
      });
    };
    // A piece, added in another tab as the room is emptied; its notice came then.
    await refusedAt(1793311800_000, '/act2/piece');
    const came = 1793311800_000 / 1000;
    expect(toldVisitors(resetting, came)).toBe('One moment: the lab is starting over.');
    // Start over, pressed two seconds later and refused in the same words.
    await refusedAt(1793311802_000, '/reset');
    expect(toldVisitors(resetting, came)).toBe('One moment: the lab is starting over.');
    // Its own notice, had the first been dismissed by then, says its own line.
    expect(toldVisitors(resetting, 1793311802_000 / 1000)).toBe(
      'One moment: the lab is already starting over.',
    );
    // The piece again, later: the same ask and the same sentence, noted at its own moment.
    await refusedAt(1793311809_000, '/act2/piece');
    expect(toldVisitors(resetting, 1793311809_000 / 1000)).toBe(
      'One moment: the lab is starting over.',
    );
    expect(toldVisitors(resetting, 1793311802_500 / 1000)).toBe(
      'One moment: the lab is already starting over.',
    );
    // Two in one moment: the first is the one whose push made the notice.
    await refusedAt(1793311820_000, '/reset');
    await refusedAt(1793311820_000, '/act2/piece');
    expect(toldVisitors(resetting, 1793311820_000 / 1000)).toBe(
      'One moment: the lab is already starting over.',
    );
    clock.mockRestore();
  });

  test('a refusal that is not shown leaves nothing to tell a visitor', async () => {
    let session = 'the-last-attendee';
    const { result } = renderHook(() => useApiAction(), {
      wrapper: withSession(vi.fn(), () => session),
    });
    let refuse: (error: Error) => void = () => {};
    act(() => {
      void result.current.run(() => new Promise((_, reject) => (refuse = reject)));
    });
    session = 'the-next-attendee';
    const emptied = 'The room is being emptied: wait for it to finish.';
    await act(async () => refuse(new ApiError(409, emptied)));
    expect(toldVisitors(emptied)).toBeUndefined();
  });

  test('the page keeps what it told of its newest fifty refusals, and lets the oldest go', async () => {
    const { result } = renderHook(() => useApiAction(), { wrapper: withNotices(vi.fn()) });
    for (let i = 0; i < 51; i += 1) {
      await act(async () => {
        await result.current.run(() =>
          Promise.reject(new ApiError(404, `The sandbox holds no rule approved for host-${i}:443.`)),
        );
      });
    }
    const gone = (i: number) => `The sandbox holds no rule approved for host-${i}:443.`;
    expect(toldVisitors(gone(0))).toBeUndefined();
    expect(toldVisitors(gone(1))).toBe('That is no longer there: the room has changed since.');
    expect(toldVisitors(gone(50))).toBe('That is no longer there: the room has changed since.');
  });
});
