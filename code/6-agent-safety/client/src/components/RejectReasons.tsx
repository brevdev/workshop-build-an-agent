import { useEffect, useEffectEvent, useId, useRef, useState } from 'react';
import { sendsOnEnter } from '../a11y/enter';
import { topLayer } from '../a11y/layers';
import { byTouch } from '../a11y/touch';
import { NOT_THEIRS_PRESETS, REJECT_PRESETS } from '../content/rejectReasons';

// The longest reason the web app takes (RejectRequest in shellblocks/server/routes.py).
const MAX_REASON = 200;

// The air left round the field once its card has scrolled it into view.
const FIELD_AIR = 8;

// Brings `field` into view in the card it stands in, where that card is too short to show it,
// as in a place 240 px tall: the card scrolls, by as much as puts the field's far edge in view
// with a little air, and nothing else moves. The screen never scrolls, so this is not the
// browser's scrollIntoView, which would scroll the stage under the card as well.
function showInCard(field: HTMLElement): void {
  const card = field.closest<HTMLElement>('.approval-card');
  if (card === null) return;
  const place = card.getBoundingClientRect();
  const at = field.getBoundingClientRect();
  if (at.bottom > place.bottom) card.scrollTop += at.bottom - place.bottom + FIELD_AIR;
  else if (at.top < place.top) card.scrollTop -= place.top - at.top + FIELD_AIR;
}

type RejectReasonsProps = {
  // A decision is on its way: no reason can be sent.
  disabled: boolean;
  // Whether the agent is told the reason, as on the attendee's latest request. On any other card
  // OpenShell records it alone (its gateway does): a word to the agent would cancel the run
  // under way.
  toAgent: boolean;
  onReject: (reason: string) => void;
  // Back to Approve and Reject. Escape does the same.
  onBack: () => void;
};

// Why the request is rejected, which the gateway records, and the agent is told on the attendee's
// latest request: a preset, or the attendee's own words, sent with Reject or Enter. A reason is
// required. The field has focus when the reasons open, so that typing starts there, and is in
// view then, in a card too short to show all of the reasons (showInCard). Opened by a finger
// (a11y/touch.ts), the first reason has the focus instead and the field waits for a tap of its
// own: a kiosk with no keys brings its on-screen keyboard up for a field in focus, over the
// reasons ready to pick. The reasons say who
// is told: the agent, or, on a card that is not the attendee's own, OpenShell, by the name the
// visitor knows it by; the gateway is a part of it that the door has not named.
export function RejectReasons({ disabled, toAgent, onReject, onBack }: RejectReasonsProps) {
  const titleId = useId();
  const field = useRef<HTMLInputElement>(null);
  const presets = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState('');
  const reason = typed.trim();
  const onEscape = useEffectEvent(onBack);
  const rejectTyped = () => {
    if (!disabled && reason !== '') onReject(reason);
  };

  useEffect(() => {
    // The card sits under the room in a screen that never scrolls: focus must not scroll it.
    // The card itself scrolls, and brings the field into view. A finger's press leaves the field
    // be, and the card where its reasons are.
    if (byTouch()) {
      presets.current?.querySelector('button')?.focus({ preventScroll: true });
    } else {
      field.current?.focus({ preventScroll: true });
      if (field.current !== null) showInCard(field.current);
    }
    // Escape anywhere on the page closes them, but not while a modal is up over the page, such
    // as the presenter menu: that Escape is the modal's.
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && topLayer() === null) onEscape();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="reject-reasons" role="group" aria-labelledby={titleId}>
      <div className="reject-reasons-head">
        <p id={titleId} className="reject-reasons-title">
          {toAgent ? 'Tell the agent why' : 'Tell OpenShell why'}
        </p>
        <button type="button" className="approval-card-link" onClick={onBack}>
          Back
        </button>
      </div>
      <div ref={presets} className="reject-reasons-presets">
        {(toAgent ? REJECT_PRESETS : NOT_THEIRS_PRESETS).map((preset) => (
          <button
            key={preset}
            type="button"
            className="reject-reasons-preset"
            disabled={disabled}
            onClick={() => onReject(preset)}
          >
            {preset}
          </button>
        ))}
      </div>
      {/* No form, which the launcher's frame would not submit (as in ChatInput): Enter in the
          field and Reject each send by a handler of their own. */}
      <div className="reject-reasons-own">
        <input
          ref={field}
          className="reject-reasons-input"
          type="text"
          aria-label="Your own reason"
          placeholder="Or type one"
          value={typed}
          maxLength={MAX_REASON}
          disabled={disabled}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => {
            if (!sendsOnEnter(e)) return;
            e.preventDefault();
            rejectTyped();
          }}
        />
        <button
          type="button"
          className="reject-reasons-confirm"
          disabled={disabled || reason === ''}
          onClick={rejectTyped}
        >
          Reject
        </button>
      </div>
    </div>
  );
}
