import { motion } from 'framer-motion';
import { useEffect, useState, type ReactNode } from 'react';
import { api } from '../api/client';
import type { ExportView, Recap } from '../api/types';
import { FileList } from '../components/FileList';
import { RecapCard } from '../components/RecapCard';
import { useApiAction } from '../hooks/useApiAction';
import type { ScreenProps } from '.';
import './TakeHomeScreen.css';

// What the export is doing, by its step, while it runs. Before it runs (its step is empty), and at
// a step this screen does not know, it is preparing.
const STEP_LINES = new Map([
  ['render', 'Writing your agent and its shell…'],
  ['scan', 'Checking that no key got in…'],
  ['write', 'Packing the repo…'],
  ['zip', 'Making it downloadable…'],
  ['push', 'Pushing it to GitHub…'],
]);
const PREPARING = 'Preparing your repo…';

// An address with a place to wrap after each slash, so that a line ends between its parts rather
// than inside a word.
function wrappable(url: string): ReactNode[] {
  return url.split('/').flatMap((part, i) => (i === 0 ? [part] : ['/', <wbr key={i} />, part]));
}

// The three columns come up one after the other.
function rise(order: number) {
  return {
    initial: { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.4, delay: 0.1 + order * 0.12 },
  };
}

// Act 3: the take-home. While the export runs, what it is doing; once it is done, the address of
// the repo (the demo's QR code of it is not in this client), a recap of what the attendee built,
// and what the repo holds, with where the rules they
// approved went, if one they approved still stands (the recap's `standing`); when it failed,
// that it did, and a way to try again. The screen takes no Enter: a stray one must not reset the
// kiosk.
export function TakeHomeScreen({ view, config, content }: ScreenProps) {
  const { status, step, url, recap } = view.export;
  let shown: ReactNode;
  if (status === 'done' && url !== null && recap !== null) {
    shown = <Done view={view} config={config} content={content} url={url} recap={recap} />;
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

// The repo is made. Build another is the one thing to press, and only a click on it, or a key on
// it with the focus, presses it. Once the reset is taken it stays down: the next session's screen
// takes over.
function Done({ view, config, content, url, recap }: ScreenProps & { url: string; recap: Recap }) {
  const { run, busy, done } = useApiAction();
  const scanLine =
    view.export.mode === 'github'
      ? 'Scan to open the repo on GitHub'
      : 'Scan to download the repo from this kiosk';

  return (
    <div className="takehome-done">
      <h1 className="takehome-title">Your agent and its shell</h1>
      <div className="takehome-columns">
        <motion.div className="takehome-side" {...rise(0)}>
          <figure className="takehome-qr">
            {/* The address is not a link: on the kiosk it would lead away from the screen. It
                takes three lines while public_url is 28 characters at most (config.py). */}
            <figcaption className="takehome-qr-caption">
              <p className="takehome-url">{wrappable(url)}</p>
              <p className="takehome-scan">{scanLine}</p>
            </figcaption>
          </figure>
          <button
            type="button"
            className="takehome-button primary"
            disabled={busy || done}
            onClick={() => run(() => api.reset())}
          >
            Build another
          </button>
        </motion.div>
        <motion.div {...rise(1)}>
          <RecapCard recap={recap} view={view} config={config} content={content} />
        </motion.div>
        <motion.div className="takehome-side" {...rise(2)}>
          <FileList files={view.export.files} />
          {/* Only for rules that still stand: one approved and then revoked is in no policy,
              and the recap's own line says it was taken back. */}
          {recap.standing > 0 && (
            <p className="takehome-note">
              The rules you approved lived only in this sandbox. The repo carries them in
              policy.yaml.
            </p>
          )}
        </motion.div>
      </div>
    </div>
  );
}

// The export failed: that it did, and what to do, with Try again and Build another. Why is the
// backend's to say, in words that may name a file, a step or a token: they are not the
// visitor's, and never show here. They go to the console, once for each reason, for whoever
// runs the kiosk and opens it. Try again stays down from the moment it is taken until the export
// reports again, as running or as failed once more: a second export while one runs would only
// be refused.
function Failed({ exported }: { exported: ExportView }) {
  const retry = useApiAction();
  const reset = useApiAction();
  // The export view that Try again was taken for. Each time the export reports, the stream brings
  // a new view, even for a failure in the same words as the last.
  const [retried, setRetried] = useState<ExportView | null>(null);
  const resetting = reset.busy || reset.done;
  const reason = exported.error;

  useEffect(() => {
    if (reason !== null) console.error(`The take-home was not packed: ${reason}`);
  }, [reason]);

  const tryAgain = async () => {
    setRetried(exported);
    // A refusal is a notice, and Try again can be taken again.
    if (!(await retry.run(() => api.exportRepo()))) setRetried(null);
  };

  return (
    <div className="takehome-failed">
      <p className="takehome-error" role="alert">
        We could not pack your repo. Try again, or build another.
      </p>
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
          onClick={() => reset.run(() => api.reset())}
        >
          Build another
        </button>
      </div>
    </div>
  );
}
