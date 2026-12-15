import { AnimatePresence } from 'framer-motion';
import { type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ApiError, errorMessage } from './api/client';
import { reloadPage } from './api/reload';
import { SnapshotsContext, useSessionStream } from './api/stream';
import { ConnectionLost } from './components/ConnectionLost';
import { FakeBanner } from './components/FakeBanner';
import { NoticeToasts } from './components/NoticeToasts';
import { ResetButton } from './components/ResetButton';
import { Stage } from './components/Stage';
import { TopBar } from './components/TopBar';
import { CurrentSessionContext, PushNoticeContext, tellVisitors } from './hooks/useApiAction';
import { useConfig } from './hooks/useConfig';
import { useContent } from './hooks/useContent';
import { keepOnly } from './hooks/useKeptSwitch';
import { NoticesContext } from './hooks/useNotices';
import { type ScreenId, screenOf, setupSays, stageOf } from './screens';
import { Screen } from './screens/Screen';
import './App.css';

// blocky-bits colored the screens after the chosen model. This app keeps NVIDIA green.
const ACCENT = {
  '--accent-color': '#76B900',
  '--accent-light': '#8dc63f',
  '--accent-glow': 'rgba(118, 185, 0, 0.4)',
  '--accent-subtle': 'rgba(118, 185, 0, 0.1)',
};

// What the web app says to a device that may not drive the kiosk, such as a phone that opened the
// kiosk's address: every /api route, the stream among them, refuses it with 403 and one sentence
// (shellblocks/server/clients.py). Null for any other failure, or none.
function refusalOf(error: Error | null): string | null {
  return error instanceof ApiError && error.status === 403 ? error.detail : null;
}

// A screen as it comes on display, which it tells App. App's slide keeps the screen before it
// mounted until it has slid out, and mounts this one only then: so the screen on display is the
// last to have come, and the frame that goes with a screen changes as the screens do.
function OnDisplay({
  screen,
  onDisplay,
  children,
}: {
  screen: ScreenId;
  onDisplay: (screen: ScreenId) => void;
  children: ReactNode;
}) {
  // Before the page is painted, so that a screen never shows a moment in another's frame.
  useLayoutEffect(() => onDisplay(screen), [screen, onDisplay]);
  return children;
}

// The frame of every screen: the screen for the phase, the notices, and the
// dim while the stream is down, which hides the reset as well (App.css). Over the take-home and
// resetting screens stand the fake backend's banner and the top bar, with the reset at its
// right end. The stage, the one screen of the pass itself, fills the page under neither: it has a
// header of its own, with the reset in it, and its own small tag for the fake backend.
//
// There is no landing page. The page opens on the stage, at the agent's builder, whatever the
// session: one nobody has started yet shows the builder with nothing picked, and one another
// tab started shows as it stands. Opening the page, or loading it again, starts nothing and
// resets nothing: the visitor's first action in the builder starts the session (useChanges).
// The reset, and the kiosk's own after a while with nobody at it, come back to that builder. The screens
// get the session from here and nowhere else, with the stream's count of its snapshots, by which
// the 3D room tells a view rebuilt from nothing. A device the web app refuses sees the web app's
// sentence over the whole page instead, and nothing else: no notice, no Retry, and no connection
// overlay, since its stream is refused too.
//
// The notices stand at the page's bottom right, over every screen but the stage: there that
// corner is the chat's box and Send, and the stage draws them itself, in the band its panels
// leave free (StageLayout), from what it is handed here (NoticesContext). Here they say plain
// words, always: technical mode, which shows the backend's own, is the stage's.
function App() {
  const { view, connected, closed, notices, snapshots, dismiss, pushNotice, currentSession } =
    useSessionStream();
  const { config, error: configError } = useConfig();
  const { content, error: contentError } = useContent();
  const loadError = configError ?? contentError;
  const refusal = refusalOf(loadError);
  // The screen on display: the one before the session's own for as long as it slides out.
  const [displayed, setDisplayed] = useState<ScreenId | null>(null);
  // The notices to show: all but one in the words the setup screen says already, as the lab
  // sends both when it finds itself down (setupSays). The reason is said once, on that screen.
  const told = view === null ? null : setupSays(view);
  const toShow = useMemo(
    () => (told === null ? notices : notices.filter((notice) => notice.text !== told)),
    [notices, told],
  );
  const shown = useMemo(() => ({ notices: toShow, dismiss }), [toShow, dismiss]);
  // The session on show, by its id, and whether nobody has started it yet: undefined until the
  // stream has brought a session.
  const sessionId = view?.id;
  const unstarted = view?.phase === 'idle';
  // The session the tab last kept things for, and whether it was still to start then.
  const kept = useRef<{ id: string; unstarted: boolean } | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    for (const [name, value] of Object.entries(ACCENT)) root.style.setProperty(name, value);
  }, []);

  // The notice keeps how the web app answered, as every notice keeps the words of whoever
  // spoke; the learner reads what to press (NoticeToasts).
  useEffect(() => {
    if (loadError === null || refusal !== null) return;
    const said = `This page could not load the lab's setup: ${errorMessage(loadError)}`;
    tellVisitors(said, "This page could not load the lab's setup. Press Retry.");
    pushNotice(said, 'error');
  }, [loadError, refusal, pushNotice]);

  // What this tab keeps of a session's pass, technical mode, Switchyard in the room and that
  // its agent has arrived, is kept by the session's id (useKeptSwitch), which a reset changes.
  // Only the session on show's is kept: what an ended one left goes as the next takes its
  // place. A session still to start is on show as any other, at its builder, and keeps its own:
  // its id is the one it starts under. But one put back to idle with the id it had, as a
  // presenter's forced jump leaves it and no reset does, keeps none: what the last pass left
  // would carry into the next visitor's. It is let go here, where the jump lands, rather than in
  // the hooks' keys: no event tells the page when a pass began, so there is nothing else of a
  // pass to key them by. The stage that is up through such a jump lets go of its own
  // (StageScreen).
  useEffect(() => {
    if (sessionId === undefined) return;
    const was = kept.current;
    kept.current = { id: sessionId, unstarted };
    const putBack = unstarted && was !== null && was.id === sessionId && !was.unstarted;
    keepOnly(putBack ? null : sessionId);
  }, [sessionId, unstarted]);

  if (refusal !== null) {
    return (
      <div className="app">
        <main className="app-refused">
          <h1 className="app-refused-text">{refusal}</h1>
        </main>
      </div>
    );
  }

  const ready = view !== null && config !== null && content !== null;
  const screen = view && screenOf(view);
  // The banner and the top bar stand over every screen but the stage, and the lab's setup, whose
  // one action is its own: nothing of the room, its reset among it, works before the lab is up.
  const framed = displayed !== null && displayed !== 'stage' && displayed !== 'setup';

  return (
    <PushNoticeContext value={pushNotice}>
      <CurrentSessionContext value={currentSession}>
        <NoticesContext value={shown}>
          <div className="app">
            {ready && framed && <FakeBanner fake={config.fake} />}
            {ready && framed && (
              <TopBar view={view}>
                <ResetButton view={view} />
              </TopBar>
            )}
            <main className="app-screen">
              {/* The page could not load the lab: Retry loads it again, at the stand-in that
                  handed this tab over when one did (api/reload.ts). */}
              {loadError !== null && (
                <div className="app-retry">
                  <button
                    type="button"
                    className="app-retry-button"
                    onClick={() => reloadPage()}
                  >
                    Retry
                  </button>
                </div>
              )}
              {loadError === null && ready && screen && (
                <AnimatePresence mode="wait">
                  <Stage key={stageOf(screen)}>
                    <SnapshotsContext value={snapshots}>
                      <OnDisplay screen={screen} onDisplay={setDisplayed}>
                        <Screen id={screen} view={view} config={config} content={content} />
                      </OnDisplay>
                    </SnapshotsContext>
                  </Stage>
                </AnimatePresence>
              )}
            </main>
            {displayed !== 'stage' && <NoticeToasts notices={toShow} onDismiss={dismiss} />}
            {!connected && <ConnectionLost closed={closed} />}
          </div>
        </NoticesContext>
      </CurrentSessionContext>
    </PushNoticeContext>
  );
}

export default App;
