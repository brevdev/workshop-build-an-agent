// Which screen shows for each phase of the session. `Screen` renders the screen for an id.
import type { ConfigResponse, ContentResponse, Phase, SessionView } from '../api/types';

export type ScreenId = 'stage' | 'takehome' | 'resetting';

// What every screen is given. Nothing but App reads the stream.
export type ScreenProps = { view: SessionView; config: ConfigResponse; content: ContentResponse };

const SCREENS: Record<Phase, ScreenId> = {
  // There is no landing page: a session nobody has started yet shows the stage, at the agent's
  // builder, with nothing picked. The visitor's first action there starts it (useChanges).
  idle: 'stage',
  // The stage, from the agent's builder to the last piece of the shell: one screen for all of
  // it, whose left panel follows the step (StageScreen).
  'act1.tools': 'stage',
  'act1.building': 'stage',
  'act1.unshielded': 'stage',
  'act2.build': 'stage',
  'act2.sealing': 'stage',
  'act2.run': 'stage',
  'act3.export': 'takehome',
  reset: 'resetting',
};

export function screenFor(phase: Phase): ScreenId {
  return SCREENS[phase];
}

// The stage a screen shows on, which keys the slide from one screen to the next: each screen has
// its own. Every phase of the pass shows the one stage screen, and so does the session before it
// is started, under this one key, so that it is mounted once and never slides out between two of
// them.
export function stageOf(screen: ScreenId): string {
  return screen;
}
