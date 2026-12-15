import { type ReactNode, useEffect, useId, useRef } from 'react';
import { PIECES, type PieceName } from '../../api/types';
import { type ExplainedBuild, explainerFor } from '../../content/pieces';
import { RealThing } from '../RealThing';

type PieceExplainerProps = {
  // The explainer's id, which the row of its piece names as what it opens.
  id: string;
  piece: PieceName;
  // The piece's name for the visitor's build, as its row says it (content/pieces.ts, pieceName).
  name: string;
  // What of the build the explainer's words follow, so that it says only what is so for it:
  // its models, and whether a tool of it takes a key.
  build: ExplainedBuild;
  // The real thing behind each block for this build, as the web app renders it (the session's
  // `artifacts`): the explainer folds its piece's away.
  artifacts: Record<string, string>;
  // What the visitor does with the piece, drawn as the explainer's one action: Test it, while
  // the piece is the one it tests. Null for none.
  action: ReactNode;
  // Run the learner's code for the piece again, for a piece that is in (RunAgain). Null for none.
  again: ReactNode;
  onClose: () => void;
};

// A piece's explainer, docked in the pieces panel under the rows: the piece's name and which of
// the five it is, one plain sentence, a few short points that name the real parts, the opening
// of a point in bold where the owner's mockup has it so, what to watch for, and at its foot its
// one action, when it has one (`action`: Test it), Run my code again for a piece that is in
// (`again`), and the real thing behind it for this build,
// folded away until it is opened (RealThing). That fold is the one place the panel shows raw
// text. × closes it; the panel closes it on Escape.
//
// It is the last thing in the panel, and keeps to the height the panel has left for it
// (PiecesPanel.css): its text scrolls inside it, behind its foot, which stays in sight, so that
// the action is never a scroll away. As it opens, its head and the sentence under it are brought
// into view, by the least scroll that shows them, should the panel itself have to scroll, as on a
// screen shorter than the stage is made for. The real thing is brought into view the same way as
// its fold opens.
export function PieceExplainer({
  id,
  piece,
  name,
  build,
  artifacts,
  action,
  again,
  onClose,
}: PieceExplainerProps) {
  const titleId = useId();
  const card = useRef<HTMLElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const { lead, points, watch, artifact } = explainerFor(piece, build);
  const real = artifacts[artifact] ?? '';

  useEffect(() => {
    // Where there is no layout to scroll, as in jsdom, there is no scrollIntoView either.
    head.current?.scrollIntoView?.({ block: 'nearest' });
    // The fold says that it opened with an event that does not bubble: it is heard on its way
    // down to the fold.
    const node = card.current;
    const onToggle = (event: Event) => {
      const fold = event.target;
      if (!(fold instanceof HTMLDetailsElement) || !fold.open) return;
      fold.scrollIntoView?.({ block: 'nearest' });
    };
    node?.addEventListener('toggle', onToggle, true);
    return () => node?.removeEventListener('toggle', onToggle, true);
  }, []);

  return (
    <section ref={card} id={id} className="piece-explainer" aria-labelledby={titleId}>
      <div ref={head} className="piece-explainer-head">
        <div className="piece-explainer-top">
          <h3 id={titleId} className="piece-explainer-title">
            {name}
          </h3>
          <span className="piece-explainer-count">
            Piece {PIECES.indexOf(piece) + 1} of {PIECES.length}
          </span>
          <button
            type="button"
            className="piece-explainer-close"
            aria-label="Close"
            onClick={onClose}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
        <p className="piece-explainer-lead">{lead}</p>
      </div>
      <ul className="piece-explainer-points">
        {points.map(({ text, leadIn = '' }) => (
          <li key={text}>
            {leadIn !== '' && <b>{leadIn}</b>}
            {text.slice(leadIn.length)}
          </li>
        ))}
      </ul>
      {watch !== null && <p className="piece-explainer-watch">{watch}</p>}
      {(action !== null || again !== null || real !== '') && (
        <div className="piece-explainer-foot">
          {action}
          {again}
          <RealThing artifact={real} />
        </div>
      )}
    </section>
  );
}
