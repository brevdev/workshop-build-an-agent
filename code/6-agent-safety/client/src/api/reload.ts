// Loading the lab's page again, when its server is lost or refused (Reload, on the lost
// connection's screen; Retry, when the page could not load the lab).
//
// There is one lab server on a machine. A second opening of the lab's tile starts a stand-in,
// which hands its tab to the server that runs, behind the same proxy, and names the tab first:
// this prefix, then its own address as the browser saw it (lab/server/handover.py). If the
// server that ran first is stopped, as the launcher stops it when its own tab is closed,
// reloading a tab it was handed finds nothing there: the tab goes back to its stand-in, which
// takes over as the lab's server.
const HANDED_OVER = 'm6lab:';

// The address of the stand-in that handed this tab over, by the tab's name: the address after
// the prefix, when it is an http or https one on the page's own origin (`here`, the page's
// address). Null for any other name: a tab's name may be anything another page gave it.
export function handedFrom(name: string, here: string): string | null {
  if (!name.startsWith(HANDED_OVER)) return null;
  let saved: URL;
  try {
    saved = new URL(name.slice(HANDED_OVER.length));
  } catch {
    return null;
  }
  if (saved.protocol !== 'http:' && saved.protocol !== 'https:') return null;
  return saved.origin === new URL(here).origin ? saved.href : null;
}

// Load the lab's page again: at the stand-in that handed this tab over, in place of this page,
// or else here, as a reload does.
export function reloadPage(): void {
  const name = typeof window.name === 'string' ? window.name : '';
  const saved = handedFrom(name, location.href);
  if (saved === null) location.reload();
  else location.replace(saved);
}
