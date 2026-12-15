import { useEffect, useId, useRef, useState } from 'react';
import { giveFocusBack, topLayer } from '../a11y/layers';
import { reloadPage } from '../api/reload';
import './ConnectionLost.css';

// How long the stream may be down before the screen says so: a blip passes unremarked. The stream
// asks the browser to try again 2 s after it drops (its `retry` field, SSE_RETRY_MS in
// shellblocks/server/bus.py), which every browser obeys, so a drop that the first try mends never
// dims the screen. 5 s is also Firefox's own wait, for a stream that drops before it could say so.
const LOST_AFTER_MS = 5000;

// The screen while the event stream is down, which App mounts for as long as it is: nothing for
// LOST_AFTER_MS, then a dim over everything. `closed` says the browser gave up reconnecting, and
// then only a reload brings the stream back: Reload loads the page again, at the stand-in that
// handed this tab over when one did (api/reload.ts), since the server it handed the tab to may be
// the one that is gone.
//
// It is a modal alert dialog, the top layer of the page: the focus comes into it, onto Reload once
// there is one, so that no key reaches the screen under it (Enter does not start a pass, and the
// screens' Enter yields to a modal), and what is under it lets the focus go to it. The focus
// stays in it: Tab from Reload, either way, or anything else that takes the focus out of it,
// brings the focus back to Reload, or to the dialog while there is nothing to press, so that
// Enter or Space never presses a button under it. When the stream comes back, the focus goes
// back to where it was.
export function ConnectionLost({ closed }: { closed: boolean }) {
  const [shown, setShown] = useState(false);
  const titleId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  const reload = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => setShown(true), LOST_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!shown) return;
    const node = dialog.current;
    const before = document.activeElement;
    // Gone with the dialog, the focus is on the page, unless it went on somewhere since.
    return () => giveFocusBack(before, node);
  }, [shown]);

  useEffect(() => {
    if (shown) (closed ? reload.current : dialog.current)?.focus();
  }, [shown, closed]);

  useEffect(() => {
    if (!shown) return;
    const node = dialog.current;
    const onFocusIn = (e: FocusEvent) => {
      const target = e.target;
      if (node === null || !(target instanceof Node) || node.contains(target)) return;
      if (topLayer() !== node) return;
      (reload.current ?? node).focus();
    };
    document.addEventListener('focusin', onFocusIn);
    return () => document.removeEventListener('focusin', onFocusIn);
  }, [shown]);

  if (!shown) return null;
  return (
    <div
      ref={dialog}
      className="connection-lost"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={titleId}
      tabIndex={-1}
    >
      {closed ? (
        <>
          <p id={titleId} className="connection-lost-text">
            The connection was lost.
          </p>
          <button
            ref={reload}
            type="button"
            className="connection-lost-reload"
            onClick={() => reloadPage()}
          >
            Reload
          </button>
        </>
      ) : (
        <p id={titleId} className="connection-lost-text">
          <span className="connection-lost-spinner" aria-hidden="true" />
          Reconnecting…
        </p>
      )}
    </div>
  );
}
