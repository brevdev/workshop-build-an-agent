import type { SessionView } from '../api/types';
import './StatusPill.css';

type Pill = { text: string; tone: 'green' };

// What the sandbox around the agent is now, where there is something to say: that it is ready,
// with the policy's version, once it is up.
function pillFor({ phase, sandbox }: SessionView): Pill | null {
  if ((phase === 'act2.run' || phase === 'act3.export') && sandbox.status === 'ready') {
    const version = sandbox.policy_version === null ? '' : ` · policy v${sandbox.policy_version}`;
    return { text: `Sandbox ready${version}`, tone: 'green' };
  }
  return null;
}

export function StatusPill({ view }: { view: SessionView }) {
  const pill = pillFor(view);
  if (pill === null) return null;
  return (
    <span className="status-pill" role="status" data-tone={pill.tone}>
      {pill.text}
    </span>
  );
}
