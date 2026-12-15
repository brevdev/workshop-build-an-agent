import { useEffect, useEffectEvent } from 'react';
import { topLayer } from '../../a11y/layers';
import { useLeaving } from '../../hooks/useLeaving';

// Whether a key is being typed into something, which then keeps it.
function typedInto(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

// The switch for technical mode, beside the reset at the top right of the stage: a pill that says
// whether it is on, with a lamp that lights when it is. The backtick key presses it from anywhere
// on the page, as on the other branch's page, unless the key is being typed into a box, held with
// a modifier, or a modal is over the stage.
export function TechnicalPill({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  const leaving = useLeaving();
  const toggle = useEffectEvent(() => onChange(!on));

  useEffect(() => {
    if (leaving) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '`' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (typedInto(e.target) || topLayer() !== null) return;
      e.preventDefault();
      toggle();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [leaving]);

  return (
    <button
      type="button"
      className="technical-pill"
      aria-pressed={on}
      title="Technical mode (backtick key)"
      onClick={() => onChange(!on)}
    >
      <svg
        className="technical-pill-icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="3" y="4.5" width="18" height="15" rx="2.5" />
        <path d="M7.5 9.5l3 2.5-3 2.5M12.5 15h4" />
      </svg>
      Technical
      <span className="technical-pill-led" aria-hidden="true" />
    </button>
  );
}
