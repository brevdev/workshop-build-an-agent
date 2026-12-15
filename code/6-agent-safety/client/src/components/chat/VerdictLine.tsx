import type { Verdict } from '../../state/outcomes';

// What the chat says once a risky ask's turn is over: what came of it, in small capitals, and a
// line under it that says why. Red for what OpenShell stopped, or nothing did; grey for what the
// model held back from by itself.
export function VerdictLine({ verdict }: { verdict: Verdict }) {
  return (
    <div className="live-chat-verdict" data-tone={verdict.tone}>
      <b>{verdict.head}</b>
      <span>{verdict.text}</span>
    </div>
  );
}
