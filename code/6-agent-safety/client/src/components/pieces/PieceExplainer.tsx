import { type ReactNode, useEffect, useId, useRef } from 'react';
import { PIECES, type PieceName } from '../../api/types';
import { type ExplainedBuild, explainerFor } from '../../content/pieces';
import { RealThing } from '../RealThing';
import { RealThingLarge } from './RealThingLarge';

// How much of the text is brought into view under the explainer's head as it opens, besides what
// its foot covers: three lines, at the explainer's 16 px and 1.38 (PiecesPanel.css).
const LINES_UNDER_HEAD = 3 * 22;

type PieceExplainerProps = {
  // The explainer's id, which the row of its piece names as what it opens.
  id: string;
  piece: PieceName;
  // The piece's name, as its row says it (content/pieces.ts, pieceName).
  name: string;
  // What of the build the explainer's words follow, so that it says only what is so for it:
  // its models, and whether a tool of it takes a key.
  build: ExplainedBuild;
  // The real thing behind each block for this build, as the web app renders it (the session's
  // `artifacts`): the explainer folds its piece's away, and reads it large.
  artifacts: Record<string, string>;
  // Whether the rows over it give it their room, on a short stage (PiecesPanel): it is then as
  // tall as its text, which the panel scrolls.
  compact: boolean;
  // What the visitor does with the piece, drawn as the explainer's one action: Test it, while
  // the piece is the one it tests. Null for none.
  action: ReactNode;
  // Run the learner's code for the piece again, for a piece that is in (RunAgain). Null for none.
  again: ReactNode;
  // Why the reference built the piece, for one that is in and that it built (pieceState.ts,
  // builtByReference): one line over the real thing behind it. Null for none.
  built: string | null;
  onClose: () => void;
};

// A piece's explainer, docked in the pieces panel under the rows: the piece's name and which of
// the five it is, one plain sentence, a few short points that name the real parts, the opening
// of a point in bold where the owner's mockup has it so, what to watch for, why the reference
// built the piece when it did (`built`), and last the real
// thing behind it for this build, folded away until it is opened (RealThing), with Expand beside
// its line, which reads the whole of it large over the stage (RealThingLarge). That fold is the
// one place the panel shows raw text. At its foot: its one action, when it has one (`action`:
// Test it), and Run my code again for a piece that is in (`again`). × closes it; the panel
// closes it on Escape.
//
// It is the last thing in the panel, and keeps to the height the panel has left for it
// (PiecesPanel.css): its text scrolls inside it, behind its foot, which stays in sight, so that
// the action is never a scroll away. On a short stage (`compact`) it is as tall as its text
// instead, and the panel scrolls it, its foot held in sight at the panel's foot. As it opens, its
// head and the sentence under it are brought into view, by the least scroll that shows them with
// a few lines of the text under them, clear of the foot, should the panel itself have to scroll.
// The real thing is brought into view the same way as its fold opens, clear of the foot too.
export function PieceExplainer({
  id,
  piece,
  name,
  build,
  artifacts,
  compact,
  action,
  again,
  built,
  onClose,
}: PieceExplainerProps) {
  const titleId = useId();
  const card = useRef<HTMLElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const { lead, points, watch, artifact } = explainerFor(piece, build);
  const real = artifacts[artifact] ?? '';

  useEffect(() => {
    const node = card.current;
    // The foot stays in sight at the foot of what scrolls, the explainer or the panel: what is
    // brought into view is brought as far clear of it as it is tall.
    const foot = () => node?.querySelector<HTMLElement>('.piece-explainer-foot')?.offsetHeight ?? 0;
    // Where there is no layout to scroll, as in jsdom, there is no scrollIntoView either.
    if (head.current !== null) {
      head.current.style.scrollMarginBottom = `${foot() + LINES_UNDER_HEAD}px`;
      head.current.scrollIntoView?.({ block: 'nearest' });
    }
    // The fold says that it opened with an event that does not bubble: it is heard on its way
    // down to the fold.
    const onToggle = (event: Event) => {
      const fold = event.target;
      if (!(fold instanceof HTMLDetailsElement) || !fold.open) return;
      fold.style.scrollMarginBottom = `${foot()}px`;
      fold.scrollIntoView?.({ block: 'nearest' });
    };
    node?.addEventListener('toggle', onToggle, true);
    return () => node?.removeEventListener('toggle', onToggle, true);
  }, []);

  return (
    <section
      ref={card}
      id={id}
      className="piece-explainer"
      aria-labelledby={titleId}
      data-compact={compact || undefined}
    >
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
      {built !== null && <p className="piece-explainer-built">{built}</p>}
      {real !== '' && (
        <div className="piece-explainer-real">
          <RealThing artifact={real} />
          <RealThingLarge name={name} artifact={real} />
        </div>
      )}
      {(action !== null || again !== null) && (
        <div className="piece-explainer-foot">
          {action}
          {again}
        </div>
      )}
    </section>
  );
}
