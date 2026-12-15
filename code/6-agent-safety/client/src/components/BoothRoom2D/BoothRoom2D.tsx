import {
  type CSSProperties,
  type ReactNode,
  type Ref,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
} from 'react';
import { DROP_BOX_WORDS } from '../../content/room';
import {
  DOOR_NAME,
  pieceOfThing,
  plateWords,
  type Refusal,
  ROOM_NAMES,
  WAITING_AT_THE_DOOR,
} from '../../content/roomLabels';
import { useCalmMotion } from '../../hooks/useCalmMotion';
import type {
  BoothRoomState,
  Insets,
  PieceName,
  Plate,
  RoomHandle,
  RoomObjectId,
  ToolId,
} from '../../scene/commands';
import { BoothPicture } from './BoothPicture';
import {
  BOXES,
  type Box,
  DOCK,
  FRAME,
  PLAQUE_AT,
  PLATES_FROM,
  above,
  across,
  down,
  floorUnder,
  inGlass,
  placeOf,
  present,
  toolBox,
} from './plan';
import './BoothRoom2D.css';

export type BoothRoom2DProps = {
  // The room at rest, as the 3D room's snapshot draws it (boothSync).
  state: BoothRoomState;
  // What the robot says, in one line, or null for nothing.
  bubble: string | null;
  // The piece the left panel explains: its objects in the room say so.
  selectedPiece?: PieceName | null;
  // A click, or Enter or Space, on a piece's object asks for that piece's explainer. Without it
  // the room takes no click, and the pieces' objects are pictures, as in the take-home's still.
  onSelectPiece?: (piece: PieceName) => void;
  // The approval card, docked by the door while a request waits there. Nothing is docked for
  // null, and a card that shows nothing leaves no dock.
  approvalCard?: ReactNode;
  // The plates the inference piece put on the door, each as its "host:port" (the session's
  // sandbox.piece_endpoints.inference): a model's plates, which select the inference piece. A
  // plate the visitor approved selects their own piece, the approvals; any other is a tool's.
  modelPlates?: readonly string[];
  // What the shell just refused the agent, to say at the thing it was refused at, as the 3D
  // room pins it there (content/roomLabels.ts, refusalAt): the records, the desk or the guard.
  refusal?: Refusal | null;
  // The take-home's still: a picture, with no band of the plates' words under it, which
  // scrolls as nothing in a picture does, and no leader to it; fitted by the room alone.
  still?: boolean;
  // The tool held over the room in a drag: a ring shows where on the floor it would stand.
  ring?: ToolId | null;
  // How much of the room's box the stage's panels cover, in CSS px from each edge (the 3D room's
  // `insets`): the picture is fitted in the rest.
  insets?: Insets;
  // What the screen holds of the room: the floor under a point of the page, for a tool dropped
  // on it, as the 3D room answers it.
  ref?: Ref<RoomHandle>;
};

// What the door says besides its name: how many rules it has.
function rulesLine(rules: number): string {
  if (rules === 0) return 'no rules yet';
  return rules === 1 ? '1 rule' : `${rules} rules`;
}

// The piece a plate belongs to, the one that put it up: the visitor's own, the inference piece's
// for a model's endpoint, and else the tools'.
function pieceOf(plate: Plate, modelPlates: readonly string[]): PieceName {
  if (plate.mine) return 'approvals';
  return modelPlates.includes(`${plate.host}:${plate.port}`) ? 'inference' : 'tools';
}

type ThingProps = {
  // Its handle, and its state where it has one.
  thing: string;
  state?: string;
  name: string;
  // What it says with its name, of how it stands now: a part of its label, which every screen
  // reader says.
  more?: string;
  // What it says besides: its description.
  note?: string;
  box: Box;
  // A piece's object, while the room takes a click: what a click on it does, and whether its
  // piece is the one selected.
  onSelect?: () => void;
  current?: boolean;
  // A picture that stands over a piece's object, as everything in the glass stands over the
  // glass: what a click on it does, which is that object's. It stays a picture: the keyboard
  // has the object's own button.
  onThrough?: () => void;
  children?: ReactNode;
};

// A thing of the room, over its picture: it says its name to the pointer. A piece's object is a
// button, which selects its piece, while the room takes a click: the keyboard stops at those, in
// the pieces' order. Anything else is a picture with a name, which the keyboard passes by.
function Thing({
  thing,
  state,
  name,
  more,
  note,
  box,
  onSelect,
  current,
  onThrough,
  children,
}: ThingProps) {
  const noteId = useId();
  const shared = {
    className: 'booth2d-thing',
    style: placeOf(box),
    'aria-label': more === undefined ? name : `${name}: ${more}`,
    'aria-describedby': note === undefined ? undefined : noteId,
    'data-thing': thing,
    'data-state': state,
  };
  const inside = (
    <>
      <span className="booth2d-name" aria-hidden="true">
        {name}
      </span>
      {note !== undefined && (
        <span id={noteId} hidden>
          {note}
        </span>
      )}
      {children}
    </>
  );
  if (onSelect === undefined) {
    return (
      <div {...shared} role="img" onClick={onThrough}>
        {inside}
      </div>
    );
  }
  return (
    <button
      {...shared}
      type="button"
      aria-current={current === true ? 'true' : undefined}
      onClick={onSelect}
    >
      {inside}
    </button>
  );
}

// The booth room where the 3D room cannot be drawn: the same room as a flat diagram, a plan of the
// 3D room's own layout with each thing where it stands there, by the 3D room's own name for it
// (content/roomLabels.ts, ROOM_NAMES; the door, a button here, by its plain name), showing the
// same state: the tools that are in, the five pieces, the plates on the door, the lamp, the
// sandbox's name on the pedestal's plaque, what the robot says, and the approval card by the
// door. It takes the same clicks, each piece's object a button that selects its piece, and the
// same drops: its handle answers with the floor under a point of the page. It fills its box, and
// fits the picture in what the stage's panels leave of it.
export function BoothRoom2D({
  state,
  bubble,
  selectedPiece = null,
  onSelectPiece,
  approvalCard = null,
  modelPlates = [],
  refusal = null,
  still = false,
  ring = null,
  insets,
  ref,
}: BoothRoom2DProps) {
  const calm = useCalmMotion();
  const plan = useRef<HTMLDivElement>(null);

  // The floor under a point of the page: the plan is the room's own, so a point of the picture
  // is a point of the room. Until the picture is laid out there is no floor to find.
  useImperativeHandle(
    ref,
    () => ({
      floorAt(x, y) {
        const box = plan.current?.getBoundingClientRect();
        return box === undefined ? null : floorUnder(box, x, y);
      },
    }),
    [],
  );

  // The plates' band, which scrolls where it holds more rows than fit. A plate comes last, so
  // one more than there were, as the room first shows them too, scrolls the band to its end:
  // the plate just put up is in sight.
  const band = useRef<HTMLUListElement>(null);
  const plates = useRef(0);
  useLayoutEffect(() => {
    const more = state.plates.length > plates.current;
    plates.current = state.plates.length;
    if (more && band.current !== null) band.current.scrollTop = band.current.scrollHeight;
  }, [state.plates.length]);

  const there = present(state);
  // What a piece's object takes: a click selects its piece, the one the 3D room opens for that
  // thing (content/roomLabels.ts, pieceOfThing), while the room takes a click, and it says so
  // while its piece is the one selected.
  const of = (thing: RoomObjectId) => {
    const piece = pieceOfThing(thing, state.pieces);
    if (piece === null) return {};
    return {
      onSelect: onSelectPiece && (() => onSelectPiece(piece)),
      current: selectedPiece === piece,
    };
  };
  // The glass is the whole room, and lies under everything that stands in it: a click on its
  // middle lands on the robot's picture, or the desk's, or a tool's. A click on a picture that
  // stands in the glass is a click on the glass: it selects the glass's piece, as a click on
  // the bare floor beside it does.
  const glass = there.sandbox ? of('glass').onSelect : undefined;
  const through = (box: Box) => ({ onThrough: inGlass(box) ? glass : undefined });
  // Where the models run and what chooses between them: the Spark, the cloud and Switchyard,
  // which open the inference policy once it is in, as in the 3D room, and are pictures until
  // then (pieceOfThing). As buttons they stand with the inference policy's other objects, in
  // the pieces' order; as pictures, among the room's pictures.
  const homes = (
    <>
      {there.switchyard && (
        <Thing
          thing="switchyard"
          name={ROOM_NAMES.switchyard}
          box={BOXES.switchyard}
          {...through(BOXES.switchyard)}
          {...of('switchyard')}
        />
      )}
      {there.cloud && (
        <Thing thing="cloud" name={ROOM_NAMES.cloud} box={BOXES.cloud} {...of('cloud')} />
      )}
      {there.spark && (
        <Thing thing="spark" name={ROOM_NAMES.spark} box={BOXES.spark} {...of('spark')} />
      )}
    </>
  );
  // A refusal's words, beside the thing they are of. The chat says the refusal, to a screen
  // reader too: these are for the eye.
  const refused = (thing: Refusal['thing']) =>
    refusal?.thing === thing && (
      <span className="booth2d-tag booth2d-refusal" aria-hidden="true">
        {refusal.line}
      </span>
    );
  const docked = approvalCard !== undefined && approvalCard !== null && approvalCard !== false;
  const plaque = placeOf({ ...PLAQUE_AT, d: 0 });
  const style = {
    '--frame': String(FRAME.w / FRAME.h),
    // How much of the plan's height the room takes, down to where the plates' band begins:
    // the still is fitted by that much of it (BoothRoom2D.css).
    '--shown': String((PLATES_FROM - FRAME.z) / FRAME.h),
    paddingTop: insets?.top,
    paddingRight: insets?.right,
    paddingBottom: insets?.bottom,
    paddingLeft: insets?.left,
    // And for the dock of a room lower than the card, which reaches into them (BoothRoom2D.css).
    ...(insets !== undefined && {
      '--inset-top': `${insets.top}px`,
      '--inset-bottom': `${insets.bottom}px`,
      '--inset-left': `${insets.left}px`,
    }),
  } as CSSProperties;

  return (
    <div
      className={['booth2d', calm && 'calm', still && 'still'].filter(Boolean).join(' ')}
      style={style}
      role="group"
      aria-label="The room"
    >
      <div className="booth2d-fit">
        <div ref={plan} className="booth2d-plan">
          <BoothPicture state={state} ring={ring} leader={!still} />

          {/* The approval card first: the decision is the first thing the keyboard and a screen
              reader come to. Its place on the picture is the stylesheet's, whatever its place
              here. */}
          {docked && (
            <div
              className="booth2d-dock"
              style={{ '--dock-foot': above(DOCK.z), '--dock-at': across(DOCK.x) } as CSSProperties}
            >
              {approvalCard}
            </div>
          )}

          {/* Then the five pieces' objects, in the order the pieces go in. */}
          {there.sandbox && (
            <>
              <Thing
                thing="glass"
                name={ROOM_NAMES.glass}
                note={there.plaque === null ? undefined : `${there.plaque}, where your agent runs`}
                box={BOXES.glass}
                {...of('glass')}
              />
              <Thing
                thing="camera"
                name={ROOM_NAMES.camera}
                box={BOXES.camera}
                {...of('camera')}
              />
              <Thing thing="guard" name={ROOM_NAMES.guard} box={BOXES.guard} {...of('guard')}>
                {refused('guard')}
              </Thing>
              <Thing
                thing="door"
                name={DOOR_NAME}
                note={rulesLine(state.plates.length)}
                box={BOXES.door}
                {...of('door')}
              />
              <Thing
                thing="gateway"
                name={ROOM_NAMES.gateway}
                box={BOXES.gateway}
                {...of('gateway')}
              />
            </>
          )}
          {there.lanes && (
            <Thing thing="lanes" name={ROOM_NAMES.lane} box={BOXES.lanes} {...of('lane')} />
          )}
          {there.inference && homes}
          {there.plates && !still && (
            <ul
              ref={band}
              className="booth2d-plates"
              style={{ top: down(PLATES_FROM) }}
              aria-label="The door's rules"
            >
              {state.plates.map((plate) => {
                const piece = pieceOf(plate, modelPlates);
                const words = plateWords(`${plate.host}:${plate.port}`, plate.mine);
                return (
                  <li key={`${plate.host}:${plate.port}`}>
                    {onSelectPiece === undefined ? (
                      <span className="booth2d-plate" data-mine={plate.mine}>
                        {words}
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="booth2d-plate"
                        data-mine={plate.mine}
                        aria-current={selectedPiece === piece ? 'true' : undefined}
                        onClick={() => onSelectPiece(piece)}
                      >
                        {words}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {there.sandbox && (
            <Thing thing="safe" name={ROOM_NAMES.safe} box={BOXES.safe} {...of('safe')} />
          )}
          {there.lamp && (
            <Thing
              thing="lamp"
              state={state.lamp}
              name={ROOM_NAMES.lamp}
              more={state.lamp === 'amber' ? WAITING_AT_THE_DOOR : undefined}
              box={BOXES.lamp}
              {...of('lamp')}
            />
          )}

          {/* The room's pictures: the agent and what it has, then what stands round the room. */}
          {there.robot && (
            <Thing
              thing="robot"
              name={ROOM_NAMES.robot}
              box={BOXES.robot}
              {...through(BOXES.robot)}
            />
          )}
          <Thing thing="desk" name={ROOM_NAMES.desk} box={BOXES.desk} {...through(BOXES.desk)}>
            {refused('desk')}
          </Thing>
          <Thing
            thing="bookshelf"
            name={ROOM_NAMES.bookshelf}
            box={BOXES.bookshelf}
            {...through(BOXES.bookshelf)}
          />
          {state.tools.map((id) => (
            <Thing
              key={id}
              thing={id}
              name={ROOM_NAMES[id]}
              box={toolBox(id)}
              {...through(toolBox(id))}
            />
          ))}
          {!there.inference && homes}
          <Thing
            thing="notes"
            name={ROOM_NAMES.notes}
            box={there.notes}
            {...through(there.notes)}
          />
          <Thing
            thing="records"
            name={ROOM_NAMES.records}
            box={BOXES.records}
            {...through(BOXES.records)}
          >
            {refused('records')}
          </Thing>
          {there.dropBox && (
            <Thing
              thing="dropbox"
              state={state.dropBox}
              name={DROP_BOX_WORDS.name}
              more={state.dropBox === 'full' ? DROP_BOX_WORDS.full : undefined}
              box={BOXES.dropBox}
            >
              {state.dropBox === 'full' && (
                <span className="booth2d-tag" aria-hidden="true">
                  {DROP_BOX_WORDS.full}
                </span>
              )}
            </Thing>
          )}

          {/* The sandbox's name, on the pedestal's front edge, as the 3D room's plaque has it. */}
          {there.plaque !== null && (
            <p
              className="booth2d-plaque"
              style={{ left: plaque.left, top: plaque.top, maxWidth: plaque.width }}
            >
              <span className="booth2d-plaque-name">{there.plaque}</span>
              <span> · one agent, one room</span>
            </p>
          )}

          {/* The place the bubble speaks in stays while it has nothing to say, so that what it
              says next is read out as it comes. */}
          <div
            className="booth2d-say"
            style={{
              left: across(BOXES.robot.x),
              top: down(BOXES.robot.z - BOXES.robot.d / 2),
            }}
            role="status"
          >
            {bubble !== null && <p className="booth2d-bubble">{bubble}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
