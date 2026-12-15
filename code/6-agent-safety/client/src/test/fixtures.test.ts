import { describe, expect, test } from 'vitest';
import { idleView } from './fixtures';

// The view most tests start from is the one the lab's server opens a session with
// (lab/server/session.py): the page never starts a session, and nothing the server sends is
// simulated.
describe('the base view of the tests', () => {
  test("is where the lab's server opens a session: at the agent with no OpenShell, nothing simulated", () => {
    expect(idleView.phase).toBe('act1.unshielded');
    expect(idleView.fake).toBe(false);
  });

  test('has the lab up, and no command run yet', () => {
    expect(idleView.setup.status).toBe('ready');
    expect(idleView.setup.steps.map((step) => step.status)).toEqual(Array(7).fill('done'));
    expect(idleView.commands).toEqual([]);
  });
});
