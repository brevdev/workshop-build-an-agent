import { SandboxWhy } from '../components/risks/SandboxWhy';
import type { PassChip } from '../state/passSteps';
import type { PassSteps } from '../state/usePassSteps';

// The steps of the pass, each with its press, and why the sandbox was not added when it was not:
// as the stage took them (StagePass), the same ones the presenter's menu presses.
type StepChipsProps = { pass: PassSteps };

// The steps of the pass, as chips over the TUI, as the other branch's dock has them: the ones
// done checked, the next one filled, the rest dim. The next one takes its step: the dock stands
// in the left panel's place, so without it a presenter in technical mode could not go on.
//
// Which chips there are, which one takes a press now, and what its press does is usePassSteps's:
// what the session's view says of the steps, joined with the hook each step's panel stands on,
// so that a chip is live exactly when that panel's button would take a press, and does what it
// would do. The stage calls that hook, once, and hands the dock what it answers: the chips
// call nothing themselves.
//
// Every chip is a button. One that takes no press says so (aria-disabled), keeps the focus it
// has, and says why in its title. A chip is filled only while it takes a press, but for Build the
// agent, which stays filled until the agent is built, as the other branch's does; Take it home
// is drawn plain.
//
// Under the chips, for as long as it stands: why the sandbox was not added, when a press of Add
// the sandbox here found a shell that did not begin, in the risks panel's own line, said as it
// comes. A title alone shows to no touch and no keyboard, and is read out to no one.
export function StepChips({ pass }: StepChipsProps) {
  const { steps, failure } = pass;

  return (
    <>
      <ol className="tech-chips" role="list" aria-label="The steps">
        {steps.map(({ chip, press, says }, place) => {
          const next = chip.state === 'next' && (press !== null || chip.id === 'build');
          const look = next ? (chip.id === 'home' ? 'ready' : 'next') : lookOf(chip.state);
          return (
            // A chip is keyed by its place in the row, not by its step: the row's buttons then
            // stay as the steps change under them, and the keyboard's focus with them. Keyed by
            // its step, the chip just pressed would go as its step ends, and drop the focus to
            // the page.
            <li key={place}>
              <button
                type="button"
                className="tech-chip"
                data-state={look}
                aria-current={next ? 'step' : undefined}
                aria-disabled={press === null || undefined}
                title={says || undefined}
                // A chip keeps its place, and the one just pressed is held by its call and
                // then by its step: but for Build the agent, whose place is Add the sandbox's
                // once the agent is built. So a press is a press of its own, as on the builder's
                // one button: never the second click of a double click, and never Enter still
                // held down, each of which is the press before it going on.
                onClick={(event) => {
                  if (event.detail <= 1) press?.();
                }}
                onKeyDown={(event) => {
                  if (event.repeat && event.key === 'Enter') event.preventDefault();
                }}
              >
                {chip.state === 'done' && (
                  <svg
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    role="img"
                    aria-label="Done"
                  >
                    <path d="M3.5 8.5l3 3 6-7" />
                  </svg>
                )}
                {chip.label}
              </button>
            </li>
          );
        })}
      </ol>
      {failure !== null && <SandboxWhy failure={failure} className="tech-why" />}
    </>
  );
}

// How a chip that is not the step to take is drawn: checked, or dim.
function lookOf(state: PassChip['state']): 'done' | 'dim' {
  return state === 'done' ? 'done' : 'dim';
}
