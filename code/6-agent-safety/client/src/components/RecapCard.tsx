import { Fragment, useId } from 'react';
import type {
  ConfigResponse,
  ContentResponse,
  PieceName,
  Recap,
  RecapModel,
  SessionView,
} from '../api/types';
import { seatedModels } from '../content/models';
import { PIECE_ROWS, pieceName } from '../content/pieces';
import { StageRoom } from './stage/StageRoom';
import './RecapCard.css';

type RecapCardProps = {
  recap: Recap;
  // The session, /api/config and /api/content, from which the still of the room is drawn.
  view: SessionView;
  config: ConfigResponse;
  content: ContentResponse;
};

// What a screen reader is told the still is: what the picture shows, in plain words.
const STILL = 'A picture of your agent in the room you built round it';

// What follows a part of a line that is not its last: the dot, inside the part's own box, so that
// a row of the line ends with it and never begins with it.
const dotAfter = (index: number, count: number) => (index < count - 1 ? ' ·' : '');

// The pieces of the shell, after their label: each by the name its row had in the pieces panel
// (`nameOf`), in the order they went in. Each name is a box of its own (RecapCard.css), with the
// dot after it, so that a narrow card breaks the line between two pieces, never inside a name.
function PiecesLine({
  pieces,
  nameOf,
}: {
  pieces: PieceName[];
  nameOf: (piece: PieceName) => string;
}) {
  return pieces.map((piece, index) => (
    <Fragment key={piece}>
      {index > 0 && ' '}
      <span className="recap-card-piece">
        {`${nameOf(piece)}${dotAfter(index, pieces.length)}`}
      </span>
    </Fragment>
  ));
}

// The models, after their label: one model by its name alone, as it took every step; two each
// with the steps it took, the efficient seat's first, which says how much of the work the
// efficient model did. Each model is a box of its own (RecapCard.css), with the dot after it, so
// that a narrow card breaks the line between two models, never inside one's name.
function ModelsLine({ models }: { models: RecapModel[] }) {
  if (models.length === 1) return <span className="recap-card-model">{models[0].label}</span>;
  return (
    <>
      {models.map((model, index) => (
        <Fragment key={model.id}>
          {index > 0 && ' '}
          <span className="recap-card-model">
            {`${model.label}, ${model.steps} ${model.steps === 1 ? 'step' : 'steps'}`}
            {dotAfter(index, models.length)}
          </span>
        </Fragment>
      ))}
    </>
  );
}

// What the visitor built, on the take-home screen: a still of their own room as the session left
// it, the stage's room settled and with no hands (StageRoom, `frozen`), drawn from the session
// alone, so that a page loaded again or late draws it too. Under it, the lines of the export's
// recap: the pieces of the shell, the models, the tools, the skills, how many hosts the policy allows, and the
// decisions they made at the door.
//
// The still is a picture. Its box is what a screen reader is told of, by a name of its own, and
// the room stands in it inert: nothing in it takes the keyboard or the pointer, or is read out. An
// inert element is itself out of the accessibility tree, so the name is the box's, and the inert
// wrapper is inside it. What the picture leaves out of the room's words is the stylesheet's.
export function RecapCard({ recap, view, config, content }: RecapCardProps) {
  const titleId = useId();
  // The pieces this page has a row for. One it has no name for is passed over: the kiosk's last
  // screen stays up whatever the recap names.
  const pieces = recap.pieces.filter((piece) => Object.hasOwn(PIECE_ROWS, piece));
  // Each by its name for this build, as the panel had it: the inference policy's says where the
  // session's models run.
  const models = seatedModels(view, config);
  const nameOf = (piece: PieceName) => pieceName(piece, models);
  const modelsLabel = recap.models.length === 1 ? 'Model:' : 'Models:';
  // The skills the agent read, by name: pages of know-how, which are not tools. A recap from
  // before skills names none.
  const skills = recap.skills ?? [];
  return (
    <section className="recap-card" aria-labelledby={titleId}>
      <h2 id={titleId} className="recap-card-title">
        What you built
      </h2>
      <div className="recap-card-room" role="img" aria-label={STILL}>
        <div className="recap-card-still" inert>
          <StageRoom view={view} config={config} content={content} mode="frozen" />
        </div>
      </div>
      <ul className="recap-card-lines">
        {pieces.length > 0 && (
          <li>
            <span className="recap-card-label">Pieces:</span>{' '}
            <PiecesLine pieces={pieces} nameOf={nameOf} />
          </li>
        )}
        <li>
          <span className="recap-card-label">{modelsLabel}</span> <ModelsLine models={recap.models} />
        </li>
        <li>
          <span className="recap-card-label">Tools:</span> {recap.tools.join(', ')}
        </li>
        {skills.length > 0 && (
          <li>
            <span className="recap-card-label">Skills:</span> {skills.join(', ')}
          </li>
        )}
        <li>
          <span className="recap-card-label">Allowed hosts:</span> {recap.allowed_hosts}
        </li>
        <li>
          <span className="recap-card-label">Your decisions:</span> approved {recap.approved},
          rejected {recap.rejected}
          {recap.revoked > 0 && `, revoked ${recap.revoked}`}
        </li>
      </ul>
    </section>
  );
}
