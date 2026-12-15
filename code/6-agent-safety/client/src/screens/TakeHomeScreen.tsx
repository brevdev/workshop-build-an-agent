import { motion } from 'framer-motion';
import { useState, type ReactNode } from 'react';
import { api } from '../api/client';
import type { ExportView, Recap } from '../api/types';
import { FileList } from '../components/FileList';
import { RecapCard } from '../components/RecapCard';
import { useApiAction } from '../hooks/useApiAction';
import type { ScreenProps } from '.';
import './TakeHomeScreen.css';

// What the export is doing, by its step, while it runs. The lab has one step (lab/server/engine.py,
// export): it reads what the pieces wrote, what OpenShell holds, and the files in room/. Before
// it runs (its step is empty), and at a step this screen does not know, it is getting ready.
const STEP_LINES = new Map([['scan', 'Reading what your code wrote…']]);
const PREPARING = 'Getting your files ready…';

// The columns come up one after the other.
function rise(order: number) {
  return {
    initial: { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.4, delay: 0.1 + order * 0.12 },
  };
}

// Act 3: the files to keep. While the export runs, what it is doing; once the recap is there, a
// recap of what the learner built, and the files in room/ by their paths, with where the hosts
// they approved are, if one they approved still stands (the recap's `standing`); when it failed,
// that it did, in the lab's own words, and a way to try again. The files are on this machine
// already: the folder's address (`url`) is not shown, and nothing is to be scanned or
// downloaded (the demo's QR code is not in this client). The screen takes no Enter: a stray one
// must not empty the room.
export function TakeHomeScreen({ view, config, content }: ScreenProps) {
  const { status, step, recap } = view.export;
  let shown: ReactNode;
  if (status === 'done' && recap !== null) {
    shown = <Done view={view} config={config} content={content} recap={recap} />;
  } else if (status === 'failed') {
    shown = <Failed exported={view.export} />;
  } else {
    shown = (
      <div className="takehome-progress" role="status">
        <p className="takehome-progress-line">{STEP_LINES.get(step) ?? PREPARING}</p>
        <div className="takehome-progress-bar" aria-hidden="true" />
      </div>
    );
  }
  return <div className="takehome-screen">{shown}</div>;
}

// What Start over takes away, said beside it: the lab's reset empties room/ with the sandbox
// (lab/pieces.py, reset), and leaves the learner's code alone.
const START_OVER_NOTE = 'Start over takes the sandbox down and empties room/. Your room.py stays.';

// The files are gathered. Two things to press, and only a click on one, or a key on it with the
// focus, presses it: Back to the room, to the room as it was (POST act3/back), and Start over,
// which empties the room (the sandbox, its providers, room/) while the lab under it stays up. Once
// either is taken both stay down: the room's screen, or the next session's, takes over.
function Done({ view, config, content, recap }: ScreenProps & { recap: Recap }) {
  const { run, busy, done } = useApiAction();
  const down = busy || done;

  return (
    <div className="takehome-done">
      <h1 className="takehome-title">Your agent and its sandbox</h1>
      <div className="takehome-columns">
        <motion.div {...rise(0)}>
          <RecapCard recap={recap} view={view} config={config} content={content} />
        </motion.div>
        <motion.div className="takehome-side" {...rise(1)}>
          <FileList files={view.export.files} />
          {/* Only for hosts that still stand, approved by the learner or by their
              review_request(): one approved and then revoked is in no policy, and the recap's
              own line says it was taken back. */}
          {recap.standing > 0 && (
            <p className="takehome-note">
              The hosts approved at the door are in the sandbox's policy, not in these files.
            </p>
          )}
          <p className="takehome-reset-note">{START_OVER_NOTE}</p>
          <div className="takehome-actions">
            <button
              type="button"
              className="takehome-button primary"
              disabled={down}
              onClick={() => run(() => api.back())}
            >
              Back to the room
            </button>
            <button
              type="button"
              className="takehome-button secondary"
              disabled={down}
              onClick={() => run(() => api.reset())}
            >
              Start over
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

// The export failed: that it did, in the lab's own words under the line that says so (the lab
// masks a key in them before it sends them, lab.shell.mask), and what to do, with Try again and
// Back to the room, then Start over. Try again stays down from the moment it is taken until the
// export reports again, as running or as failed once more: a second export while one runs would
// only be refused.
function Failed({ exported }: { exported: ExportView }) {
  const retry = useApiAction();
  const back = useApiAction();
  const reset = useApiAction();
  // The export view that Try again was taken for. Each time the export reports, the stream brings
  // a new view, even for a failure in the same words as the last.
  const [retried, setRetried] = useState<ExportView | null>(null);
  const resetting = reset.busy || reset.done || back.busy || back.done;
  const reason = exported.error;

  const tryAgain = async () => {
    setRetried(exported);
    // A refusal is a notice, and Try again can be taken again.
    if (!(await retry.run(() => api.exportRepo()))) setRetried(null);
  };

  return (
    <div className="takehome-failed">
      <div className="takehome-error" role="alert">
        <p>Your files could not be gathered. Try again, or go back to the room.</p>
        {reason && (
          // It scrolls past its height: a box that scrolls is reached with the keyboard too.
          <pre
            className="takehome-reason"
            tabIndex={0}
            aria-label="Why your files could not be gathered"
          >
            {reason}
          </pre>
        )}
      </div>
      <div className="takehome-actions">
        <button
          type="button"
          className="takehome-button primary"
          disabled={retried === exported || resetting}
          onClick={tryAgain}
        >
          Try again
        </button>
        <button
          type="button"
          className="takehome-button secondary"
          disabled={resetting}
          onClick={() => back.run(() => api.back())}
        >
          Back to the room
        </button>
        <button
          type="button"
          className="takehome-button secondary"
          disabled={resetting}
          onClick={() => reset.run(() => api.reset())}
        >
          Start over
        </button>
      </div>
    </div>
  );
}
