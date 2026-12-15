// What the risks panel reads of a session, from its view alone. The steps of the pass read the
// same (state/passSteps.ts), so that a chip and the panel's button never say two things of one
// session.
import type { SessionView } from '../../api/types';
import { answeringIn } from '../../hooks/useBusy';
import { stageStep } from '../stage/stageStep';

// Whether the session lets the sandbox be added from What can go wrong: it is at that step, and
// the agent with no shell is not answering a try. The view's half of Add the sandbox's `ready`
// (useAddSandbox).
export function canAddSandbox(view: SessionView): boolean {
  return stageStep(view) === 'risks' && !answeringIn(view.transcripts.twin ?? []);
}
