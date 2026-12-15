import type { SessionView } from '../../api/types';
import { ResetButton } from '../ResetButton';
import { TechnicalPill } from './TechnicalPill';
import './StageHeader.css';

type StageHeaderProps = {
  view: SessionView;
  title: string;
  // The line under the title, or '' for a step that has none.
  sub: string;
  technical: boolean;
  onTechnical: (on: boolean) => void;
};

// The stage's own header, over the room, in the place of main's top bar: at the left, whose demo
// this is, the step's title and the line under it; at the right, the Technical pill and main's
// reset, as it is on every other screen. The reset's question opens in that row, in the reset's
// place: the Technical pill, its left neighbour, moves left to make room for it, and back as the
// question goes (ResetButton.tsx).
export function StageHeader({ view, title, sub, technical, onTechnical }: StageHeaderProps) {
  return (
    <header className="stage-header">
      <div className="stage-head">
        <p className="stage-eyebrow">
          <b>NVIDIA</b> BUILD YOUR FIRST OPENSHELL AGENT
        </p>
        <h1 className="stage-title">{title}</h1>
        {sub !== '' && <p className="stage-sub">{sub}</p>}
      </div>
      <div className="stage-buttons">
        <TechnicalPill on={technical} onChange={onTechnical} />
        <ResetButton view={view} />
      </div>
    </header>
  );
}
