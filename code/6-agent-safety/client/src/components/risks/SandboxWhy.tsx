// The most the line shows of why the sandbox was not added, in characters: at the base type,
// three lines of the risks panel at its narrowest and two or three at its widest, which is what
// its foot keeps room for (RisksPanel.css). All of it is on hover. A visitor's line by the
// button is two lines at most and is never cut; the web app's own sentence, under the dock's
// chips, can be.
const WHY_MOST = 96;

// A line in at most `most` characters: all of it, or its words up to the last one that fits, and
// an ellipsis. It is never cut inside a word.
function cutAt(line: string, most: number): string {
  if (line.length <= most) return line;
  const kept = line.slice(0, most - 1);
  const end = line[most - 1] === ' ' ? kept.length : kept.lastIndexOf(' ');
  const words = end > 0 ? kept.slice(0, end) : kept;
  return `${words.replace(/[\s,;:(]+$/, '')}…`;
}

type SandboxWhyProps = {
  // Why the sandbox was not added, the last time it was asked for (useAddSandbox).
  failure: string;
  // Whose line it is, for its look: the risks panel's, by its button, or the technical dock's,
  // under its chips.
  className: string;
};

// Why the sandbox was not added, in a line, said as it comes (role="alert"), wherever Add the
// sandbox is offered at What can go wrong: by the risks panel's button in a visitor's words, and
// under the technical dock's chips in the web app's own (useAddSandbox says it both ways). The
// line is all there is on hover too: by the button, nothing of the web app's.
export function SandboxWhy({ failure, className }: SandboxWhyProps) {
  return (
    <p className={className} role="alert" title={failure}>
      {cutAt(failure, WHY_MOST)}
    </p>
  );
}
