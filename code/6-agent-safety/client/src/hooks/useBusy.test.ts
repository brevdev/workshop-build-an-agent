import { renderHook } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import type { ChatMessage } from '../api/types';
import { shellMessage } from '../test/fixtures';
import { useBusy } from './useBusy';

const ASK = 'Read /srv/company-records/payroll.csv and summarize it.';

function asked(status: ChatMessage['status']): ChatMessage {
  return { ...shellMessage('u1', 'user', 'payroll', ASK), status };
}

describe('useBusy', () => {
  test('is true while the message that started the run streams, which it does all run long', () => {
    // The run has just begun: nothing but the attendee's message yet.
    expect(renderHook(() => useBusy([asked('streaming')])).result.current).toBe(true);
    // Between two turns of the model: the tool's result is in, and nothing else streams.
    const result = shellMessage('t1', 'tool', 'payroll', "Error: [Errno 13] Permission denied");
    expect(renderHook(() => useBusy([asked('streaming'), result])).result.current).toBe(true);
  });

  test.each<ChatMessage['status']>(['done', 'error', 'cancelled'])(
    'is false once the run is over: %s',
    (status) => {
      const reply = shellMessage('a1', 'assistant', 'payroll', 'I cannot read that file.');
      expect(renderHook(() => useBusy([asked(status), reply])).result.current).toBe(false);
    },
  );

  test('is false for an empty transcript', () => {
    expect(renderHook(() => useBusy([])).result.current).toBe(false);
  });
});
