import { Component, type ReactNode, type Ref, useMemo } from 'react';
import type { ConfigResponse, ContentResponse, PieceName, SessionView } from '../../api/types';
import { seatedModels } from '../../content/models';
import { boothInput } from '../../director/booth';
import { useBoothBubble } from '../../hooks/useBoothBubble';
import type { RoomHandle, ToolId } from '../../scene/commands';
import { setRoomStatus } from '../../state/roomStatus';
import { BoothRoom2D } from '../BoothRoom2D';
import { RoomView, useRefusal } from '../Room3D';
import { useStageInsets } from './stageInsets';
import './StageRoom.css';

// A tool that stands in the room is dragged: picked up (`start`), moved (`move`) and let go
// (`end`), each with whether it is over the room's floor.
export type DragToolHandler = (
  id: ToolId,
  phase: 'start' | 'move' | 'end',
  onFloor: boolean,
) => void;

export type StageRoomProps = {
  view: SessionView;
  config: ConfigResponse;
  content: ContentResponse;
  // What the room shows of the session: the agent being built, the agent with no shell, the
  // pieces going in round it; or `frozen`, the take-home's still, settled and with no hands.
  mode: 'build' | 'meet' | 'pieces' | 'frozen';
  // The session's first stage in this tab, for as long as that stage is up: the tools the agent
  // already has come in one after another.
  arriving?: boolean;
  // The tool held over the floor, whose ring shows where it would stand.
  ring?: ToolId | null;
  // Whether Switchyard stands in the room, on the stage. The take-home's still decides for
  // itself, from the session.
  switchyard?: boolean;
  onDragTool?: DragToolHandler;
  // The door's card, for the room to place by its door.
  approvalCard?: ReactNode;
  // The piece whose explainer is open, and a piece picked by one of its objects in the room.
  selectedPiece?: PieceName | null;
  onSelectPiece?: (piece: PieceName) => void;
  // Whether the visitor's hands turn, shift and zoom the room: not while the chat is wide over it.
  lookEnabled?: boolean;
  // What the stage holds of the room: the floor under a point of the page.
  ref?: Ref<RoomHandle>;
};

// The stage's room, mounted once from the agent's builder to the last piece, behind the panels: it
// fills the stage, and frames itself in what the panels leave free (useStageInsets).
//
// It is the booth room, which follows the session: its director (director/booth.ts) turns each
// view the stage draws into the scene's commands, and its words stand over it (BoothWords), the
// robot's bubble among them (useBoothBubble), for the agent in front of the visitor: the one with
// no shell until the sandbox is asked for, then the one in the sandbox. Where the 3D room cannot
// be drawn, the flat room (BoothRoom2D) stands in its place with the same state, the same
// bubble, the same clicks and the same handle. The take-home's still (`frozen`) takes no click,
// says nothing and has no card at its door: nothing in it is live, and its lamp is never amber
// (boothInput).
//
// The door's card is the stage's to hand over and the room's to place. Neither room moves the
// focus for it: as it comes it says so itself (its alert), and never takes the focus from the
// chat, where the visitor may be typing; as it goes the focus stays where the visitor has it.
//
// And there is a net under it (RoomNet): whatever the 3D room throws as it is drawn, the flat
// room takes its place, and the page stays. The net has a floor (RoomFloor): the flat room,
// and what is read of the session here for both rooms, are under it too. With the floor down
// no room is drawn, and the door's card still is: a request that waits stays the visitor's to
// answer.
export function StageRoom(props: StageRoomProps) {
  const card = props.mode === 'frozen' ? undefined : props.approvalCard;
  return (
    <RoomFloor card={card}>
      <Rooms {...props} />
    </RoomFloor>
  );
}

// The two rooms, with what both are handed of the session: the director's reading of it, the
// robot's line, the refusal to pin. All of it is drawn under the floor.
function Rooms({
  view,
  config,
  mode,
  arriving = false,
  ring = null,
  switchyard = false,
  onDragTool,
  approvalCard,
  selectedPiece = null,
  onSelectPiece,
  lookEnabled = true,
  ref,
}: StageRoomProps) {
  const insets = useStageInsets();
  const target = mode === 'build' || mode === 'meet' ? 'twin' : 'shell';
  const { words } = useBoothBubble(view, config, target);
  const still = mode === 'frozen';
  // Switchyard stands in the room as the stage says, which follows the builder's hand. The
  // take-home's still has no stage to say it: there Switchyard stands in the room of any agent
  // built on two models, as on the stage once the agent is built.
  const stands = still ? seatedModels(view, config).length > 1 : switchyard;
  const input = useMemo(
    () => boothInput({ view, config, mode, arriving, ring, switchyard: stands }),
    [view, config, mode, arriving, ring, stands],
  );
  const select = still ? undefined : onSelectPiece;
  const bubble = still ? null : words;
  const card = still ? undefined : approvalCard;
  // What the shell just refused the agent, for the flat room to say at its thing: the 3D
  // room's words pin their own, timed to the request's flight. The still says none.
  const refused = useRefusal(view);
  const refusal = still ? null : refused;
  const flat = (
    <BoothRoom2D
      ref={ref}
      state={input.state}
      bubble={bubble}
      selectedPiece={selectedPiece}
      onSelectPiece={select}
      approvalCard={card}
      modelPlates={view.sandbox.piece_endpoints.inference ?? []}
      refusal={refusal}
      still={still}
      ring={ring}
      insets={insets}
    />
  );
  return (
    <RoomNet flat={flat}>
      <RoomView
        ref={ref}
        label="The room"
        input={input}
        bubble={bubble}
        approvalCard={card}
        insets={insets}
        lookEnabled={lookEnabled}
        onDragTool={onDragTool}
        selectedPiece={selectedPiece}
        onSelectPiece={select}
        fallback={flat}
      />
    </RoomNet>
  );
}

// The floor under the net. The flat room is the net's own fallback, and is what is drawn in any
// browser that cannot draw the 3D room; and the session is read for both rooms above the net
// (Rooms). A throw in any of that, the door's card and the robot's bubble in the flat room
// included, would still unmount the page. Here it leaves an empty room instead, which draws
// no room again and so cannot go round: no room, and the page with its chat and its panels as
// they were. It stays for as long as the stage does; the next session's stage is another
// (screens/Screen.tsx). React says the error on the console, and the presenter's Health panel
// says that no room is drawn, and why.
//
// The one thing the empty room holds is the door's card (`card`), so that a request that waits
// can still be answered: only a room draws the card, and with no room the visitor's yes and no
// would be out of reach. It stands under a net of its own (CardNet), whose fallback is nothing:
// a card that throws there too is simply not drawn.
class RoomFloor extends Component<{ card?: ReactNode; children: ReactNode }, { down: boolean }> {
  state = { down: false };

  static getDerivedStateFromError(): { down: boolean } {
    return { down: true };
  }

  componentDidCatch(error: unknown): void {
    const why = error instanceof Error ? error.message : String(error);
    setRoomStatus({ kind: 'none', reason: `it stopped on an error: ${why}`, fps: null, step: null });
  }

  render(): ReactNode {
    if (!this.state.down) return this.props.children;
    const { card } = this.props;
    const held = card !== undefined && card !== null && card !== false;
    return (
      <div className="stage-room-off" role="group" aria-label="The room">
        {held && (
          <CardNet>
            <div className="stage-room-off-card">{card}</div>
          </CardNet>
        )}
      </div>
    );
  }
}

// The net under the door's card in the empty room: whatever the card throws there, as it is
// drawn or after, nothing is drawn in its place, and nothing is tried again.
class CardNet extends Component<{ children: ReactNode }, { down: boolean }> {
  state = { down: false };

  static getDerivedStateFromError(): { down: boolean } {
    return { down: true };
  }

  render(): ReactNode {
    return this.state.down ? null : this.props.children;
  }
}

// The net under the stage's room. Nothing above the stage catches what a component throws as
// it is drawn, so a throw in the 3D room, or in its words, would unmount the whole page: here
// the flat room takes the room's place instead, with the session's state, its bubble and the
// door's card, and stays for as long as the stage does. React says the error on the console as
// it catches it; the presenter's Health panel says why the flat room is drawn. What the scene
// throws as it is told of the session, or as it draws a frame, is no render's: the world and
// its host catch that (scene/world.ts, components/Room3D).
//
// What the flat room throws in its turn falls to the floor (RoomFloor), whenever it throws. As
// it is drawn, React hands the throw on by itself. After it is drawn, in an effect of its own
// or of the card in it, the throw comes back here as a new catch, and to answer it with the
// flat room again would draw the same room, whose effect would throw again, round and round
// until React gave up with the page frozen. So this net answers one catch with the flat room
// (`answered`), and throws any catch after that from its own render, which is the floor's to
// catch: the flat room is not drawn again for it.
type Caught = { broken: boolean; caught: { error: unknown } | null };

class RoomNet extends Component<{ flat: ReactNode; children: ReactNode }, Caught> {
  state: Caught = { broken: false, caught: null };

  // The catch that the flat room took the room's place for: the first.
  private answered: Caught['caught'] = null;

  static getDerivedStateFromError(error: unknown): Caught {
    return { broken: true, caught: { error } };
  }

  componentDidCatch(error: unknown): void {
    if (this.answered !== null) return;
    this.answered = this.state.caught;
    const why = error instanceof Error ? error.message : String(error);
    setRoomStatus({
      kind: '2d',
      reason: `the room stopped on an error: ${why}`,
      fps: null,
      step: null,
    });
  }

  render(): ReactNode {
    const { broken, caught } = this.state;
    if (this.answered !== null && caught !== null && caught !== this.answered) throw caught.error;
    return broken ? this.props.flat : this.props.children;
  }
}
