// What stands of the visitor's decisions at the door: which hosts are let in, and what was last
// said of one host. Read by the room's words (content/roomLabels.ts), the pieces panel, and both
// rooms' directors.
import type { Decision } from '../api/types';

// The hosts whose approval stands, as "host:port", once each, in the order approved: a revoke
// takes its host off, and an approval after it puts the host back, last.
export function approvedHosts(decisions: Decision[]): string[] {
  const hosts = new Set<string>();
  for (const decision of decisions) {
    const host = `${decision.host}:${decision.port}`;
    if (decision.decision === 'approved' && !hosts.has(host)) hosts.add(host);
    if (decision.decision === 'revoked') hosts.delete(host);
  }
  return [...hosts];
}

// The decision that stands for a host: the visitor's yes, or their no, whichever came last;
// null for a host they never decided, or whose approval they took back.
export function standing(
  decisions: Decision[],
  host: string,
  port: number,
): 'approved' | 'rejected' | null {
  const of = decisions.filter((each) => each.host === host && each.port === port).at(-1);
  return of === undefined || of.decision === 'revoked' ? null : of.decision;
}
