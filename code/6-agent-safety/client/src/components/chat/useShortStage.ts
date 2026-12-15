// Whether the stage is short: under 1000 px tall, as a window of 1600 x 900, 1366 x 768 or
// 1280 x 720 gives it. The stage fills the window, so the window's height is its own. On a short
// stage the chat in its place packs closer: once something is said, one chip under "Try asking"
// with every other ask behind "More asks", and a
// risky ask's word only where it was played since the latest piece
// went in. Measured with nine risky asks, all played: at 900 px without it the log is down to
// its least and the asks scroll; a stage of 1080 px holds the chat whole.
import { useSyncExternalStore } from 'react';

const QUERY = '(max-height: 999px)';

// A browser that cannot say has a stage that is tall enough.
function short(): boolean {
  return window.matchMedia?.(QUERY).matches ?? false;
}

function subscribe(onChange: () => void): () => void {
  const height = window.matchMedia?.(QUERY);
  height?.addEventListener('change', onChange);
  return () => height?.removeEventListener('change', onChange);
}

export function useShortStage(): boolean {
  return useSyncExternalStore(subscribe, short);
}
