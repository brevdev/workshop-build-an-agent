import { useMemo, useSyncExternalStore } from 'react';
import { apiCalls, onApiCalls } from '../api/client';
import type { SessionView } from '../api/types';
import type { PassSteps } from '../state/usePassSteps';
import { onTechEvents, techEvents } from './eventLog';
import { LogLines } from './LogLines';
import { StepChips } from './StepChips';
import { technicalRows } from './technicalLog';
import { TuiView } from './TuiView';
import './TechnicalDock.css';

export type TechnicalDockProps = {
  view: SessionView;
  // The steps of the pass, each with its press, as the stage took them (StagePass): the chips
  // are drawn from them, and press through them.
  pass: PassSteps;
};

// What stands in the stage's left panel's place while technical mode is on: the real OpenShell,
// its commands and its TUI, as the other branch's live page shows them. The stage lays its place
// out (StageLayout.css, .stage-layout[data-technical] .stage-left): a column from under the
// header to where the chat ends, wider than the panel, with nothing drawn round it. Technical
// mode is the session's (useTechnical): the next session starts with the panel.
//
// Down the dock: its header; the steps of the pass, as chips, of which the next one takes its
// step as the left panel's button would (StepChips), so that the pass goes on with the dock in
// the panel's place, and under them, when the sandbox was asked for here and its shell did not
// begin, the line that says why; the real `openshell term`, read only, with its keys under it;
// and in what is left, the commands the backend runs, this page's own requests and the
// sandbox's raw log lines. This is the one place on the stage that shows raw lines, hosts with
// their ports and command lines.
//
// The stage mounts the dock as technical mode goes on and unmounts it as it goes off, and the
// dock keeps nothing of the session between the two: the TUI is the server's, and its lines are
// made from the view and from what the page keeps whether the dock is open or not, the backend's
// events since the session came to this page (eventLog.ts) and the calls the page has made
// (api/client.ts). A step that a chip asked for goes on with the dock gone, as one a panel asked
// for does: the stream says what came of it, and the steps, which are the stage's and outlast
// the dock, keep their word on the call meanwhile: a dock opened again finds the chip as it
// stands.
export function TechnicalDock({ view, pass }: TechnicalDockProps) {
  const calls = useSyncExternalStore(onApiCalls, apiCalls);
  const events = useSyncExternalStore(onTechEvents, techEvents);
  const rows = useMemo(() => technicalRows(view, calls, events), [view, calls, events]);

  return (
    <section className="tech-dock" aria-label="Technical mode">
      <h2 className="tech-kick">
        <b>Technical</b> · the real OpenShell: its commands and its TUI
      </h2>
      <StepChips pass={pass} />
      <TuiView />
      <LogLines rows={rows} />
    </section>
  );
}
