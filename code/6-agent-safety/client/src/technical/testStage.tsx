// For this folder's tests: the dock where the stage puts it.
import type { ReactNode } from 'react';
import type { ConfigResponse, SessionView } from '../api/types';
import { StagePass } from '../components/stage/StagePass';
import { PushNoticeContext } from '../hooks/useApiAction';
import { config, content } from '../test/fixtures';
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

// The dock with the steps of the pass, taken as the stage takes them: once, by the kiosk's setup
// and the backend's content (StagePass).
export function TheDock({ view, setup = config }: { view: SessionView; setup?: ConfigResponse }) {
  return (
    <StagePass view={view} config={setup} content={content}>
      {(pass) => <TechnicalDock view={view} pass={pass} />}
    </StagePass>
  );
}

// The dock where the stage puts it, with what the stage hands it.
export function Docked({ view, shown = {} }: { view: SessionView; shown?: Shown }) {
  return (
    <Around view={view} shown={shown}>
      <TheDock view={view} setup={shown.setup} />
    </Around>
  );
}
