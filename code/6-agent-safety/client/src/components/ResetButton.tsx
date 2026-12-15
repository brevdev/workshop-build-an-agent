import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { giveFocusBack, topLayer } from '../a11y/layers';
import { api } from '../api/client';
import type { SessionView } from '../api/types';
import { useApiAction } from '../hooks/useApiAction';
import { useCalmMotion } from '../hooks/useCalmMotion';
import './ResetButton.css';

// How long the question waits for an answer before it goes, as No would take it.
const ASK_MS = 6000;

// How the box goes from the pill's width to the question's, and back: one short move.
const WIDEN = { duration: 180, easing: 'ease-out' };

// The reset on every screen, at the end of the top bar, which stays from one session to the next: a
// quiet pill, "Start over". A press turns it into one question, "Start over? Your room.py stays.",
// with the focus on No, so that a stray tap, or an Enter, ends no pass. No, Escape, a press
// anywhere else, or 6 s without an answer puts the pill back. The lab's reset takes the sandbox
// down and empties room/, and leaves room.py alone (lab/pieces.py, reset).
//
// The question opens in place, in the row the pill stands in: the reset's box, which is as wide as
// what it holds, widens from the pill's width to the question's, leftward from the row's end, and
// whatever stands to its left in the row, the stage's Technical pill or the top bar's status,
// moves left with it, and back as the question goes. Nothing is laid over anything. The move is
// one short one, the browser's own (Element.animate), from the width the box had to the one it
// has: with calm motion, or in a browser with no such way, the box is simply as wide as what it
// holds. Yes, start over makes the reset call through useApiAction, with its notices: the pill
// says "Starting over…" and takes no press until the next session
// is on screen, which a reset always begins, at its builder. It waits, and will take a press again: so
// it says that it waits (aria-disabled, and why in its tooltip) and is not disabled, which would
// take it out of the keyboard's reach and drop the focus it holds to the page. A reset the web app refuses (409
// while a recovery runs) or that never reaches it is an error notice, and the pill is back at
// once. While the session itself is resetting, its phase is reset: the pill says "Starting over…"
// then too, whoever asked for the reset and whichever pill shows, and there is nothing to press.
// The stage has a pill of its own in its header, which leaves with the stage as the reset
// begins: the top bar's, a new one that made no call, says the same through the reset.
//
// Enter does the stage's one action at the build, Build the agent, wherever the focus is not on a
// control (useEnterKey), so the pill keeps the focus only for whoever reached it from the
// keyboard: pressed with a pointer, the focus goes back to the page once the question goes. And
// it never takes the focus into the next session, which opens, as each one does, with nothing
// focused, on the builder.
export function ResetButton({ view }: { view: SessionView }) {
  const { run, busy } = useApiAction();
  // The session the question is about: once another is on screen, the question has gone with it.
  const [askedOf, setAskedOf] = useState<string | null>(null);
  // The session this pill reset. While it is still the one on screen, the reset is not over.
  const [resetOf, setResetOf] = useState<string | null>(null);
  // Whether the pill was pressed from the keyboard: Enter or Space press a button with a click of
  // detail 0, a pointer with one of 1 or more.
  const byKeyboard = useRef(false);
  const box = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLButtonElement>(null);
  const question = useRef<HTMLDivElement>(null);
  const no = useRef<HTMLButtonElement>(null);
  const questionId = useId();
  const calm = useCalmMotion();
  const asking = askedOf === view.id;
  const resetting = busy || resetOf === view.id || view.phase === 'reset';

  // The box as it last stood: whether it held the question, and how wide it was. Read again
  // whenever what it holds changes, the pill's own words among it, so that the move starts from
  // the width the box really had.
  const stood = useRef<{ asking: boolean; width: number } | null>(null);
  // The box's latest move: one cut short by the next leaves the box to it.
  const latest = useRef<Animation | null>(null);
  useLayoutEffect(() => {
    const node = box.current;
    if (node === null) return;
    const was = stood.current;
    // A move still under way is ended first, where it had got to: the box is then measured at
    // rest, as wide as what it holds, and the next move starts from where the last one stopped.
    const under = latest.current;
    const reached = under?.playState === 'running' ? node.getBoundingClientRect().width : null;
    under?.cancel();
    const width = node.getBoundingClientRect().width;
    stood.current = { asking, width };
    // Only the question coming or going moves the box, and only where something moves.
    if (was === null || was.asking === asking || calm) return;
    const from = reached ?? was.width;
    if (from === width || typeof node.animate !== 'function') return;
    // While it moves, what does not fit in it yet is cut at its edge (ResetButton.css).
    node.setAttribute('data-moving', '');
    const move = node.animate([{ width: `${from}px` }, { width: `${width}px` }], WIDEN);
    latest.current = move;
    const moved = () => {
      if (move === latest.current) node.removeAttribute('data-moving');
    };
    move.finished.then(moved, moved);
  }, [asking, resetting, calm]);

  useEffect(() => {
    if (!asking) return;
    const group = question.current;
    const back = pill.current;
    const keyboard = byKeyboard.current;
    no.current?.focus();
    const cancel = () => setAskedOf(null);
    const timer = setTimeout(cancel, ASK_MS);
    // Escape is the top layer's: not the question's while a modal, such as the presenter menu, is
    // over it.
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && topLayer() === null) cancel();
    };
    // A press anywhere but on the question takes it away, and goes on to what it pressed.
    const onPointerDown = (e: PointerEvent) => {
      if (!(e.target instanceof Node) || !group?.contains(e.target)) cancel();
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown, true);
      // From the keyboard, the focus that went with the question comes back to the pill, unless
      // it has gone on somewhere since: to a pill that is resetting too, which keeps it until the
      // next session. With a pointer, it stays with the page.
      if (keyboard) giveFocusBack(back, group);
    };
  }, [asking]);

  // A new session: the pill lets go of the focus, after the question of the last one has gone.
  useEffect(() => {
    if (document.activeElement === pill.current) pill.current?.blur();
  }, [view.id]);

  const ask = (detail: number) => {
    if (resetting) return;
    byKeyboard.current = detail === 0;
    setAskedOf(view.id);
  };

  const reset = async () => {
    setAskedOf(null);
    setResetOf(view.id);
    if (!(await run(() => api.reset()))) setResetOf(null);
  };

  return (
    <div
      ref={box}
      className="reset-demo"
      data-asking={asking || undefined}
      data-calm={calm || undefined}
    >
      <button
        ref={pill}
        type="button"
        className="reset-demo-pill"
        aria-label="Start over"
        aria-disabled={resetting || undefined}
        title={resetting ? 'The lab is starting over' : undefined}
        // While the question is up it has the pill's place in the row: the pill is out of the
        // row, and still there to take the focus back as the question goes.
        style={asking ? { display: 'none' } : undefined}
        onClick={(e) => ask(e.detail)}
      >
        {resetting && <span className="spinner" aria-hidden="true" />}
        {resetting ? 'Starting over…' : 'Start over'}
      </button>
      {asking && (
        <div
          ref={question}
          className="reset-demo-confirm"
          role="group"
          aria-labelledby={questionId}
        >
          <span id={questionId} className="reset-demo-question">
            Start over? Your room.py stays.
          </span>
          <button type="button" className="reset-demo-yes" onClick={reset}>
            Yes, start over
          </button>
          <button ref={no} type="button" className="reset-demo-no" onClick={() => setAskedOf(null)}>
            No
          </button>
        </div>
      )}
    </div>
  );
}
