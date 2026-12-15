import { type ReactNode, useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { PieceName, SessionView } from '../api/types';
import { DoorSlot } from '../components/door/DoorSlot';
import { useDoorDecision } from '../components/door/useDoorDecision';
import { PiecesPanel } from '../components/pieces/PiecesPanel';
import { RisksPanel } from '../components/risks/RisksPanel';
import { StageChat } from '../components/stage/StageChat';
import { type LeftPanel, StageLayout } from '../components/stage/StageLayout';
import { StagePass } from '../components/stage/StagePass';
import { type DragToolHandler, StageRoom } from '../components/stage/StageRoom';
import { stageStep } from '../components/stage/stageStep';
import { useVerdictHint } from '../components/stage/useVerdictHint';
import { type StageCopy, stageCopy } from '../content/stageCopy';
import { useArrival } from '../hooks/useArrival';
import { useCalmMotion } from '../hooks/useCalmMotion';
import { useKeptSwitch } from '../hooks/useKeptSwitch';
import { useTechnical } from '../hooks/useTechnical';
import type { RoomHandle, ToolId } from '../scene/commands';
import type { Verdict } from '../state/outcomes';
import type { PassSteps } from '../state/usePassSteps';
import { TechnicalDock } from '../technical/TechnicalDock';
import type { ScreenProps } from '.';
import './StageScreen.css';

type StageWordsProps = {
  view: SessionView;
  routerIn: boolean;
  verdict: Verdict | null;
  // What is drawn with the words: it is handed them.
  children: (copy: StageCopy) => ReactNode;
};

// The stage's words for the session (stageCopy). The demo said them inside its builder's drag
// and drop, which held whether a change to the agent was on its way; this client has no builder,
// so no change ever is.
function StageWords({ view, routerIn, verdict, children }: StageWordsProps) {
  return children(stageCopy(view, routerIn, verdict, false));
}

// The one screen of the pass, from the agent's builder to the last piece of the shell: the room,
// the chat, the header and the reset are mounted once and stay, and only the left panel changes
// with the step: the builder, What can go wrong, the five pieces, or in technical mode the dock
// in their place. App keeps it on one stage through all of its phases (screens/index.ts), the
// session's idle among them: the page opens here, on the builder, with no landing page before
// it, and the visitor's first action in the builder starts the session (useChanges).
//
// It holds what its parts share and no view says: whether the chat is read large (the room then
// takes no hands), technical mode, the piece whose explainer is open, the tool held over the
// room's floor, whether the visitor has brought Switchyard in, which the tab keeps for the
// session as it keeps technical mode, so that a page loaded again at the build finds it where
// the visitor put it (useKeptSwitch), the room's handle, for the floor
// under a dropped card, whoever the builder's drag and drop leaves in charge of a tool
// dragged in the room, and the decision at the door that is on its way, which has to outlast
// the card the room draws (useDoorDecision). All of it is its session's: Screen mounts a stage
// of its own for each.
//
// It takes the steps of the pass with their presses, once, inside the drag and drop and round
// everything it draws (StagePass): the technical dock is handed them for its chips, and the
// presenter's menu, outside the stage, finds the same ones (state/stagePass.ts).
//
// Its hint says the step's next move, and for a moment after a risky ask's turn what came of it
// (useVerdictHint), in the verdict's tone. Its words are said under the drag and drop
// (StageWords), after the hook has noted the view.
export function StageScreen({ view, config, content }: ScreenProps) {
  const [wide, setWide] = useState(false);
  const [technical, setTechnical] = useTechnical(view.id);
  const [selectedPiece, setSelectedPiece] = useState<PieceName | null>(null);
  const [ring] = useState<ToolId | null>(null);
  const [routerIn, setRouterIn] = useKeptSwitch('switchyard', view.id);
  const room = useRef<RoomHandle | null>(null);
  const dragTool = useRef<DragToolHandler | null>(null);
  const calm = useCalmMotion();
  const arriving = useArrival(view.id, calm);
  const decision = useDoorDecision();

  // A session put back to idle with the id it had, as a presenter's forced jump leaves it and
  // no reset does, is the next visitor's, on this same stage: technical mode and Switchyard, as
  // the last pass left them, go, before the page is painted, so that the next pass opens on the
  // builder with Switchyard out. App lets go of what the tab kept of that pass.
  const started = view.phase !== 'idle';
  const wasStarted = useRef(started);
  useLayoutEffect(() => {
    if (wasStarted.current && !started) {
      setTechnical(false);
      setRouterIn(false);
    }
    wasStarted.current = started;
  }, [started, setTechnical, setRouterIn]);

  const step = stageStep(view);
  // What came of a risky ask whose turn is just over, for the moment the hint says it.
  const verdict = useVerdictHint(view);
  const { efficient, capable } = view.selection.seats;
  // Switchyard chooses between two models: it stands in the room with any agent of two, and at
  // the build once the visitor has brought it in, which is what lets the second model in.
  const two = efficient !== null && capable !== null;
  const switchyard = two || (step === 'build' && routerIn);
  // The room tells whoever is in charge at the moment of the drag, and nobody when nobody is.
  const onDragTool = useCallback<DragToolHandler>(
    (id, phase, onFloor) => dragTool.current?.(id, phase, onFloor),
    [],
  );

  // What the left panel holds, by name: the stage's frame moves the focus that falls with one
  // panel to the next (StageLayout).
  const panel: LeftPanel = technical ? 'dock' : step;
  // A piece picked by one of its objects in the room opens its explainer in the pieces panel.
  // In technical mode the dock stands in that panel's place: a pick has nothing to open, and
  // must leave nothing open behind the dock, to show as technical mode ends.
  const onSelectPiece = technical ? undefined : setSelectedPiece;

  // What can go wrong has its place from the moment the agent is built, with no press. The dock,
  // in any step's place, is handed the steps of the pass as the stage took them. The build step
  // had the demo's builder there; this client has none, and its sessions start built.
  const left = (pass: PassSteps) =>
    technical ? (
      <TechnicalDock view={view} pass={pass} />
    ) : step === 'risks' ? (
      <RisksPanel view={view} config={config} content={content} />
    ) : step === 'pieces' ? (
      <PiecesPanel
        view={view}
        config={config}
        content={content}
        selected={selectedPiece}
        onSelect={setSelectedPiece}
      />
    ) : null;

  return (
    <>
      <StagePass view={view} config={config} content={content}>
        {(pass) => (
          <div className="stage-screen">
            <StageWords view={view} routerIn={routerIn} verdict={verdict}>
              {({ title, sub, hint, tone }) => (
                <StageLayout
                  view={view}
                  title={title}
                  sub={sub}
                  hint={hint}
                  hintTone={tone}
                  technical={technical}
                  onTechnical={setTechnical}
                  wideChat={wide}
                  panel={panel}
                  left={left(pass)}
                  chat={<StageChat view={view} config={config} wide={wide} onWide={setWide} />}
                  room={
                    <StageRoom
                      ref={room}
                      view={view}
                      config={config}
                      content={content}
                      mode={step === 'risks' ? 'meet' : step}
                      arriving={arriving}
                      ring={ring}
                      switchyard={switchyard}
                      onDragTool={onDragTool}
                      approvalCard={<DoorSlot view={view} decision={decision} />}
                      selectedPiece={selectedPiece}
                      onSelectPiece={onSelectPiece}
                      lookEnabled={!wide}
                    />
                  }
                />
              )}
            </StageWords>
          </div>
        )}
      </StagePass>
    </>
  );
}
