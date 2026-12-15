// For this folder's tests: the dock where the stage puts it.
import type { ReactNode } from 'react';
import type { SessionView } from '../api/types';
import { StagePass } from '../components/stage/StagePass';
import { PushNoticeContext } from '../hooks/useApiAction';
import { type Shown, nothing } from './dockFixtures';
import { TechnicalDock } from './TechnicalDock';

type AroundProps = { view: SessionView; shown?: Shown; children: ReactNode };

// What the stage puts round the dock: the way to push a notice. The demo's stage also put its
// builder's drag and drop round all of itself (BuildDnd), which read `view`; this client has no
// builder, so `view` is read by nothing here.
export function Around({ shown = {}, children }: AroundProps) {
  const { notice = nothing } = shown;
  return <PushNoticeContext value={notice}>{children}</PushNoticeContext>;
}

// The dock with the steps of the pass, taken as the stage takes them: once, from the session
// (StagePass).
export function TheDock({ view }: { view: SessionView }) {
  return (
    <StagePass view={view}>
      {(pass) => <TechnicalDock view={view} pass={pass} />}
    </StagePass>
  );
}

// The dock where the stage puts it, with what the stage hands it.
export function Docked({ view, shown = {} }: { view: SessionView; shown?: Shown }) {
  return (
    <Around view={view} shown={shown}>
      <TheDock view={view} />
    </Around>
  );
}
