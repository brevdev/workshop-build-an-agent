import './RealThing.css';

// The real thing behind a piece for this build, as the web app renders it: a command, lines of
// the policy, a log line. It is folded away in a details element under its title, closed until it
// is opened. Nothing while the web app has not sent it.
export function RealThing({ artifact }: { artifact: string }) {
  if (artifact === '') return null;
  return (
    <details className="block-rail-real folded">
      <summary className="block-rail-real-title">The real thing behind it</summary>
      <pre className="block-rail-artifact">{artifact}</pre>
    </details>
  );
}
