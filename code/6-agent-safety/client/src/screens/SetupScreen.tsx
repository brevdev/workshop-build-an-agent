import { useId, useLayoutEffect, useRef } from 'react';
import { api } from '../api/client';
import type { CheckView, SetupStep, SetupView } from '../api/types';
import { useApiAction } from '../hooks/useApiAction';
import './SetupScreen.css';

// The page's title for each state of the lab under the room (lab/server/views.py, SetupView).
// 'ready' never shows: the room does then.
const HEADINGS: Record<SetupView['status'], string> = {
  checking: 'Looking at what is on this machine',
  running: 'Setting up the lab',
  failed: 'The lab is not set up',
  ready: 'The lab is up',
};

// What the screen says under its title while there is nothing to do but wait.
const LEADS: Partial<Record<SetupView['status'], string>> = {
  checking: 'The lab looks for its gateway, its outside world and your agent before the room opens.',
  running:
    "Each step runs real commands on this machine and shows what they print. The first time takes several minutes, most of it downloading OpenShell's images.",
};

// A step's state, in words, beside its mark.
const STATES: Record<SetupStep['status'], string> = {
  waiting: 'Waiting',
  running: 'Running',
  done: 'Done',
  failed: 'Failed',
};

// The lines a step printed, as they came: the commands with their `$`, and what they printed. A
// step that is running keeps its newest line in sight, unless the reader scrolled up to read.
function StepLines({ step }: { step: SetupStep }) {
  const ref = useRef<HTMLPreElement>(null);
  const atEnd = useRef(true);
  const live = step.status === 'running';
  useLayoutEffect(() => {
    const box = ref.current;
    if (box !== null && live && atEnd.current) box.scrollTop = box.scrollHeight;
  }, [step.lines, live]);
  return (
    <pre
      ref={ref}
      className="setup-lines"
      // A box that scrolls is reached with the keyboard too.
      tabIndex={0}
      aria-label={`What "${step.label}" printed`}
      onScroll={(event) => {
        const box = event.currentTarget;
        atEnd.current = box.scrollTop + box.clientHeight >= box.scrollHeight - 4;
      }}
    >
      {step.lines.join('\n')}
    </pre>
  );
}

// One step of the lab coming up: its mark and its state, its name, and what it printed. A step
// that is done folds its lines away, for whoever wants to read them; the one running and the one
// that failed show theirs.
function Step({ step }: { step: SetupStep }) {
  const lines = step.lines.length > 0;
  return (
    <li className="setup-step" data-status={step.status}>
      <span className="setup-mark" aria-hidden="true" />
      <div className="setup-step-head">
        <span className="setup-step-label">{step.label}</span>
        <span className="setup-step-state">{STATES[step.status]}</span>
      </div>
      {lines && step.status === 'done' && (
        <details className="setup-folded">
          <summary>What it ran</summary>
          <StepLines step={step} />
        </details>
      )}
      {lines && step.status !== 'done' && <StepLines step={step} />}
    </li>
  );
}

// The steps as the screen shows them. A lab found down once it was up keeps the steps of its
// last run, each done (lab/server/engine.py, _apply): none of that stands now, so they show as
// not yet run, with nothing of what they ran, until Try again runs them. A setup that failed at
// a step keeps its steps as they went: those before it done, and the one that failed.
function stepsShown(setup: SetupView): SetupStep[] {
  const atAStep = setup.steps.some((step) => step.status === 'failed' || step.status === 'running');
  if (setup.status !== 'failed' || atAStep) return setup.steps;
  return setup.steps.map((step) => ({ ...step, status: 'waiting', lines: [] }));
}

// Each check of this machine that failed: what it looked for, what it found, and the fix.
function Fixes({ checks }: { checks: CheckView[] }) {
  const titleId = useId();
  return (
    <section className="setup-fixes">
      <h2 id={titleId} className="setup-fixes-title">
        What to fix
      </h2>
      <ul aria-labelledby={titleId}>
        {checks.map((check) => (
          <li key={check.id} className="setup-fix">
            <b className="setup-fix-title">{check.title}</b>
            <span className="setup-fix-found">{check.detail}</span>
            <span className="setup-fix-how">{check.fix}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

// The lab under the room coming up, which App shows in place of every screen until it is up
// (screens/index.ts, screenOf): nothing in the room works before. It can take minutes the first
// time, and the page shows each step as lab/server/engine.py runs it, with the real lines it
// prints. A lab that could not be set up, or went missing once it was, says why in the server's
// own words, with each check of this machine that failed and its fix, and offers one thing to
// do: Try again, which sets the lab up again (POST api/setup). A refusal is a notice. The reason
// is said here once: App shows no toast of the same words (setupSays).
export function SetupScreen({ setup }: { setup: SetupView }) {
  const { run, busy } = useApiAction();
  const failed = setup.status === 'failed';
  const fixes = setup.checks.filter((check) => !check.ok);
  const lead = LEADS[setup.status];
  const steps = stepsShown(setup);
  return (
    <div className="setup-screen">
      <div className="setup-column">
        <h1 className="setup-title">{HEADINGS[setup.status]}</h1>
        {lead !== undefined && <p className="setup-lead">{lead}</p>}
        {failed && (
          <div className="setup-failed">
            {setup.error !== null && (
              // The lab's error can be a step's whole output: it keeps its lines and scrolls, and
              // a box that scrolls is reached with the keyboard too. Its words are its name.
              <p className="setup-error" role="alert" tabIndex={0}>
                {setup.error}
              </p>
            )}
            {fixes.length > 0 && <Fixes checks={fixes} />}
            <button
              type="button"
              className="setup-again"
              disabled={busy}
              aria-busy={busy}
              onClick={() => void run(() => api.setup())}
            >
              Try again
            </button>
          </div>
        )}
        {steps.length > 0 && (
          <ol className="setup-steps" aria-label="Steps">
            {steps.map((step) => (
              <Step key={step.id} step={step} />
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
