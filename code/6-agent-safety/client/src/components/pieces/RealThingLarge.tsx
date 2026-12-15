import {
  type KeyboardEvent,
  type PointerEvent,
  type MouseEvent,
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { topLayer } from '../../a11y/layers';
import { ExpandIcon } from '../chat/icons';
import './RealThingLarge.css';

type RealThingLargeProps = {
  // The piece's name, as its row says it: what the large view is titled by.
  name: string;
  // The real thing behind the piece, as the web app renders it: a command, lines of the policy,
  // a log line. Never empty: the explainer draws no Expand while the lab has sent nothing.
  artifact: string;
};

// Expand, beside "The real thing behind it" at the end of a piece's explainer, and what it opens:
// the real thing read large over the stage, the whole file and every command, as the terminal is
// read large from the technical dock (tui.js) and the chat from its own Expand. The fold under the
// line shows a few lines of it in the panel; this is where it is read.
//
// It opens on a layer of the stage's own, over the panels, the door's card and the chat, which
// carries the stage's type as every portal of the stage's does (.stage-portal), or over the page
// where there is no stage: a veil, and in its middle a box with the piece's name and Close at its
// head, and the text under it, which scrolls inside the box and takes the keyboard as it opens,
// so that the arrows and Page Down read on at once. It is modal: Tab goes round the text and Close
// and no further, and every other control on the stage leaves its keys to it (topLayer).
//
// Close puts it back, and so do Escape, before anything else on the page hears it (the
// explainer, the chat read large: one Escape closes one thing), and a press on the veil round
// the box that began there too, not one that selected text in the box and was let go outside it.
// The focus goes back to Expand. It goes with the explainer it was opened from.
export function RealThingLarge({ name, artifact }: RealThingLargeProps) {
  const titleId = useId();
  const expand = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLPreElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  // Where the large view is drawn while it is open: the stage it stands on, or the page. Null
  // while it is closed.
  const [layer, setLayer] = useState<Element | null>(null);
  // Whether the press now on the veil began there: only such a press closes the view.
  const downOnVeil = useRef(false);

  const open = () => setLayer(expand.current?.closest('.stage-layout') ?? document.body);
  const shut = () => {
    setLayer(null);
    expand.current?.focus();
  };

  // Escape, heard on its way down to whatever has the focus, before any other listener of the
  // page's: while this view is the page's top modal layer, it is this view's alone.
  const onEscape = useEffectEvent((event: globalThis.KeyboardEvent) => {
    if (event.key !== 'Escape' || topLayer() !== box.current) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    shut();
  });
  const isOpen = layer !== null;
  useEffect(() => {
    if (!isOpen) return;
    text.current?.focus();
    const onKeyDown = (event: globalThis.KeyboardEvent) => onEscape(event);
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isOpen]);

  // Tab and Shift-Tab go round the two things in the view that take the focus.
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab') return;
    const stops = [text.current, close.current].filter((each) => each !== null);
    const at = stops.findIndex((each) => each === document.activeElement);
    event.preventDefault();
    stops[(at + (event.shiftKey ? stops.length - 1 : 1)) % stops.length]?.focus();
  };

  const onVeilDown = (event: PointerEvent<HTMLDivElement>) => {
    downOnVeil.current = event.target === event.currentTarget;
  };
  const onVeilClick = (event: MouseEvent<HTMLDivElement>) => {
    if (downOnVeil.current && event.target === event.currentTarget) shut();
    downOnVeil.current = false;
  };

  return (
    <>
      <button
        ref={expand}
        type="button"
        className="real-thing-expand"
        aria-label="Expand the real thing behind it"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        title="Read the real thing large"
        onClick={open}
      >
        <ExpandIcon wide={false} />
        <span>Expand</span>
      </button>
      {layer !== null &&
        createPortal(
          <div className="stage-portal real-thing-large">
            <div
              className="real-thing-large-veil"
              onPointerDown={onVeilDown}
              onClick={onVeilClick}
            >
              <div
                ref={box}
                className="real-thing-large-box"
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                onKeyDown={onKeyDown}
              >
                <div className="real-thing-large-head">
                  <h2 id={titleId} className="real-thing-large-title">
                    <b>{name}</b>: the real thing behind it
                  </h2>
                  <button
                    ref={close}
                    type="button"
                    className="real-thing-large-close"
                    title="Back to the explainer (Esc)"
                    onClick={shut}
                  >
                    <ExpandIcon wide />
                    <span>Close</span>
                  </button>
                </div>
                {/* It scrolls: a box that scrolls is reached with the keyboard too. */}
                <pre
                  ref={text}
                  className="real-thing-large-text"
                  tabIndex={0}
                  aria-label={`${name}: the real thing behind it`}
                >
                  {artifact}
                </pre>
              </div>
            </div>
          </div>,
          layer,
        )}
    </>
  );
}
