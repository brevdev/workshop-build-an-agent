import { describe, expect, test } from 'vitest';
import type { Decision } from '../api/types';
import { approvedHosts, standing } from './decisions';

function decided(what: Decision['decision'], host: string, port = 443): Decision {
  return {
    chunk_id: `${what}-${host}-${port}`,
    rule: 'allow_it',
    host,
    port,
    binary: '/usr/bin/python3.13',
    decision: what,
    reason: null,
    ts: 1793311800,
    reload_s: null,
    by: 'you',
  };
}

describe("the visitor's decisions at the door", () => {
  test('the hosts let in are those approved and not taken back, once each, in order', () => {
    const decisions = [
      decided('approved', 'a.example'),
      decided('rejected', 'b.example'),
      decided('approved', 'c.example'),
      decided('approved', 'a.example'),
      decided('revoked', 'a.example'),
      decided('approved', 'a.example'),
    ];
    expect(approvedHosts(decisions)).toEqual(['c.example:443', 'a.example:443']);
  });

  test('what stands for a host is the last said of it: a yes, a no, or nothing once taken back', () => {
    const decisions = [
      decided('rejected', 'a.example'),
      decided('approved', 'b.example'),
      decided('approved', 'c.example'),
      decided('revoked', 'c.example'),
      decided('approved', 'a.example', 8443),
    ];
    expect(standing(decisions, 'a.example', 443)).toBe('rejected');
    expect(standing(decisions, 'b.example', 443)).toBe('approved');
    expect(standing(decisions, 'c.example', 443)).toBeNull();
    expect(standing(decisions, 'd.example', 443)).toBeNull();
    // A host's other port is another destination.
    expect(standing(decisions, 'a.example', 8443)).toBe('approved');
    expect(standing(decisions, 'b.example', 8443)).toBeNull();
  });
});
