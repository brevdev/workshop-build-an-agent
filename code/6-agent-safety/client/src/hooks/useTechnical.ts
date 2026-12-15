// Technical mode: the stage's left panel gives its place to the dock of the real OpenShell, its
// commands and its TUI. The Technical pill switches it, and the tab keeps it for the session it
// was switched on in (sessionStorage "shellblocks.technical.<id>" = "1", useKeptSwitch): the page
// loaded again in that session finds it on, and the next session, which a reset begins, starts
// with it off, so that the next visitor's page opens on the builder and never on the dock.
// Nothing is kept of a session that has ended, nor of one put back to idle with its id (App).
import { useKeptSwitch } from './useKeptSwitch';

export function useTechnical(sessionId: string): [boolean, (on: boolean) => void] {
  return useKeptSwitch('technical', sessionId);
}
