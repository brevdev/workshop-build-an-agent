import type { HintTone } from '../../content/stageCopy';

type HintBarProps = {
  hint: string;
  // The tone of what the hint says: a verdict's, or null for the step's own line.
  tone: HintTone;
  hidden: boolean;
};

// The stage's one line of what to do next, a pill at its foot, in the middle of what the panels
// leave free. For a moment after a risky ask's turn it says what came of it instead, in the
// verdict's tone: red, or the grey of what the model held back from. With nothing to say it is no
// pill at all, and it goes while technical mode is on or the chat is read large (`hidden`). What
// it says is told to a screen reader as it changes, and only then: the line is one element, whose
// words are set once for as long as they stay the same.
export function HintBar({ hint, tone, hidden }: HintBarProps) {
  return (
    <div className="stage-hint-band">
      <p className="stage-hint" role="status" data-tone={tone ?? undefined} hidden={hidden}>
        {hint}
      </p>
    </div>
  );
}
