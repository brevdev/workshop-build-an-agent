import { describe, expect, test } from 'vitest';
import { config, idleView } from './fixtures';

// The view most tests start from is the demo's idle view, moved to the phase where the lab's
// server opens a session (lab/server/session.py): the page never starts a session, and nothing
// the server sends is simulated. Its other fields are the demo's, which the tests were written
// to: a session of the lab's opens with the as-you-go flow, What can go wrong open, its one
// model in the first seat and its two tools, a start time, and its agent with no OpenShell
// running as a user of its own. A test that reads one of those sets it itself.
describe('the base view of the tests', () => {
  test("is the demo's idle view at the phase the lab's server opens a session at, nothing simulated", () => {
    expect(idleView.phase).toBe('act1.unshielded');
    expect(idleView.fake).toBe(false);
    // The demo's own, which the lab's server does not open with (lab/server/session.py, _new_view).
    expect(idleView.flow).toBe('classic');
    expect(idleView.selection).toEqual({ seats: { efficient: null, capable: null }, tools: [] });
  });

  test('has the lab up, and no command run yet', () => {
    expect(idleView.setup.status).toBe('ready');
    expect(idleView.setup.steps.map((step) => step.status)).toEqual(Array(7).fill('done'));
    expect(idleView.commands).toEqual([]);
  });
});

// The configuration most tests read is the demo's menu (seven models, its tools and its places),
// as the lab's server answers it in one thing: it is no fake backend's (lab/server/content.py,
// config, says fake: false), so nothing on the page says it is one.
describe('the configuration of the tests', () => {
  test("says, as the lab's server does, that the backend is not a fake", () => {
    expect(config.fake).toBe(false);
  });
});
