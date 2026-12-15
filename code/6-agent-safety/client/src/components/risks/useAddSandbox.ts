// What the risks panel's Add the sandbox does, for whoever presses it: the panel's own button,
// and the technical dock's step chip, which stands in the panel's place and presses the same.
import { useState } from 'react';
import { api, ApiError } from '../../api/client';
import type { ContentResponse, SessionView } from '../../api/types';
import { plainRefusal } from '../../content/notices';
import { useApiAction } from '../../hooks/useApiAction';
import { stageStep } from '../stage/stageStep';
import { canAddSandbox } from './risksState';

// Why the sandbox was not added, when the web app gave no answer at all to say why.
const NO_ANSWER = 'the backend did not answer. Try again.';

// Why a call to the web app failed, for the line that says so in technical mode: the web app's
// own words for a refusal. With no answer at all, the error's words are the browser's, and a
// plain reason stands in for them.
function whyNot(e: unknown): string {
  return e instanceof ApiError ? e.detail : NO_ANSWER;
}

// Why the sandbox was not added, said twice: in the web app's own words, which name a phase of
// the session, and in a visitor's (content/notices.ts).
type Why = { said: string; plainly: string };

export type AddSandbox = {
  // Begin the shell, then ask for the sandbox.
  add: () => void;
  // Its two calls are out: from the press until the second is answered, or the first refused.
  calling: boolean;
  // Whether Add the sandbox takes a press now: the session lets it be (canAddSandbox), its calls
  // are not out, and the session has not begun its shell, with the stream yet to bring the step
  // after this one.
  ready: boolean;
  // Why the sandbox was not added, the last time it was asked for at this step, in a line; null
  // when it was, and from the next press. In the web app's own words, for technical mode: its
  // dock shows it under its chips.
  failure: string | null;
  // The same in a visitor's words, with nothing of the web app's: what the risks panel says by
  // its button. The panel stands only outside technical mode.
  plainly: string | null;
};

// Begin the shell, then ask for the sandbox. A shell that does not begin leaves the session
// where it is, at What can go wrong, and `failure` and `plainly` say why, each to its reader.
// Once it has begun, the session is the pieces panel's: the seal is asked for even if whoever
// pressed has gone by then, and one that fails is a notice, as any failed call is
// (useApiAction).
//
// But for one refusal. Between the two calls the stage already shows the pieces panel, whose
// own Add the sandbox is live for that moment: pressed then, its seal may reach the web app
// first, and this one is refused for the phase it finds (409), with the sandbox under way all
// the same. That is no error to show: the screen says where the session is.
export function useAddSandbox(view: SessionView, content: ContentResponse): AddSandbox {
  const { run, busy } = useApiAction();
  // The session has begun its shell: the stage takes the step away as the new phase arrives, a
  // moment after the answer, and until then nothing more is asked for.
  const [begun, setBegun] = useState(false);
  const [failure, setFailure] = useState<Why | null>(null);
  // Both are of the session's time at What can go wrong. The panel goes with the step; the dock
  // stays, and should the session come back to the step, as a presenter's skip brings it, the
  // sandbox can be asked for anew.
  if (stageStep(view) !== 'risks' && (begun || failure !== null)) {
    setBegun(false);
    setFailure(null);
  }

  const add = () =>
    void run(async () => {
      setFailure(null);
      try {
        await api.beginShell();
      } catch (e) {
        const said = `The sandbox was not added: ${whyNot(e)}`.replace(/\s+/g, ' ').trim();
        setFailure({ said, plainly: plainRefusal(e) });
        return;
      }
      setBegun(true);
      try {
        await api.seal(content.suggested_order);
      } catch (e) {
        if (!(e instanceof ApiError && e.status === 409)) throw e;
      }
    });

  return {
    add,
    calling: busy,
    ready: canAddSandbox(view) && !busy && !begun,
    failure: failure?.said ?? null,
    plainly: failure?.plainly ?? null,
  };
}
