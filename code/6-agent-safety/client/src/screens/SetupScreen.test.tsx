import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { api, ApiError } from '../api/client';
import type { SetupView } from '../api/types';
import { PushNoticeContext } from '../hooks/useApiAction';
import { labReady } from '../test/fixtures';
import { declared, stylesheetRules } from '../test/stylesheets';
import { SetupScreen } from './SetupScreen';

vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>();
  return { ...actual, api: { setup: vi.fn() } };
});

beforeEach(() => {
  vi.resetAllMocks();
});

// The lab coming up, as lab/server/engine.py sends it: the first two steps done, the third
// running with the real lines it printed so far, the rest still to come. The commands are the
// lab's own: its first check of Docker (lab/preflight.py) and its gateway's image
// (lab/settings.py, GATEWAY_IMAGE).
const running: SetupView = {
  ...labReady,
  status: 'running',
  steps: labReady.steps.map((step, i) => ({
    ...step,
    status: i < 2 ? 'done' : i === 2 ? 'running' : 'waiting',
    lines:
      i === 0
        ? ["$ docker version --format '{{.Server.Version}}'"]
        : i === 2
          ? [
              '$ docker pull quay.io/ai-openshell/gateway:0.1.12',
              '0.1.12: Pulling from ai-openshell/gateway',
            ]
          : [],
  })),
};

// A machine that is not ready: the first step failed on two of its checks, each with its fix, in
// the lab's own words (lab/preflight.py, and engine.py for the error).
const failed: SetupView = {
  status: 'failed',
  steps: labReady.steps.map((step, i) => ({
    ...step,
    status: i === 0 ? 'failed' : 'waiting',
    lines: [],
  })),
  checks: [
    {
      id: 'kernel',
      title: 'Linux kernel 6.2 or newer, with Landlock',
      ok: false,
      detail: 'This machine runs Linux 5.15.0-91-generic.',
      fix:
        "OpenShell's file rules use a kernel feature called Landlock, which needs Linux 6.2 or " +
        'newer. Use a newer machine image (Ubuntu 24.04 or later has it).',
    },
    {
      id: 'docker',
      title: 'Docker Engine 28 or newer',
      ok: true,
      detail: 'Docker Engine 29.2.1.',
      fix: '',
    },
    {
      id: 'keys.tavily',
      title: 'TAVILY_API_KEY is set',
      ok: false,
      detail: "Not found. It is needed for the agent's web search.",
      fix: 'Add TAVILY_API_KEY to secrets.env (see the Setting up Secrets page), then try again.',
    },
  ],
  error:
    'This machine is not ready for the lab: Linux kernel 6.2 or newer, with Landlock; ' +
    'TAVILY_API_KEY is set. Each check that failed says how to fix it.',
};

function stepNamed(label: string): HTMLElement {
  return screen.getByText(label).closest('li')!;
}

describe('SetupScreen', () => {
  test('while the lab comes up: every step with its state, and the lines each printed', () => {
    render(<SetupScreen setup={running} />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Setting up the lab');
    const steps = within(screen.getByRole('list', { name: 'Steps' })).getAllByRole('listitem');
    expect(steps.map((step) => step.dataset.status)).toEqual([
      'done',
      'done',
      'running',
      'waiting',
      'waiting',
      'waiting',
      'waiting',
    ]);
    expect(within(stepNamed('Check this machine')).getByText('Done')).toBeInTheDocument();
    expect(within(stepNamed("Get OpenShell's images")).getByText('Running')).toBeInTheDocument();
    expect(within(stepNamed('Start the gateway')).getByText('Waiting')).toBeInTheDocument();
    // The real lines, as they came: the command with its `$`, then what it printed.
    const images = stepNamed("Get OpenShell's images");
    expect(images).toHaveTextContent('$ docker pull quay.io/ai-openshell/gateway:0.1.12');
    expect(images).toHaveTextContent('0.1.12: Pulling from ai-openshell/gateway');
    expect(stepNamed('Check this machine')).toHaveTextContent(
      "$ docker version --format '{{.Server.Version}}'",
    );
    // Nothing to press while it runs: it is already doing the one thing there is to do.
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  });

  test('a lab that could not be set up says why, and each failed check its fix', () => {
    render(<SetupScreen setup={failed} />);
    expect(screen.getByRole('alert')).toHaveTextContent(failed.error!);
    expect(within(stepNamed('Check this machine')).getByText('Failed')).toBeInTheDocument();
    const fixes = within(screen.getByRole('list', { name: 'What to fix' })).getAllByRole(
      'listitem',
    );
    expect(fixes).toHaveLength(2);
    expect(fixes[0]).toHaveTextContent('Linux kernel 6.2 or newer, with Landlock');
    expect(fixes[0]).toHaveTextContent('This machine runs Linux 5.15.0-91-generic.');
    expect(fixes[0]).toHaveTextContent('Use a newer machine image (Ubuntu 24.04 or later has it).');
    expect(fixes[1]).toHaveTextContent(
      'Add TAVILY_API_KEY to secrets.env (see the Setting up Secrets page), then try again.',
    );
    // A check that passed is no failure.
    expect(screen.queryByText('Docker Engine 28 or newer')).not.toBeInTheDocument();
  });

  test('a long error keeps its lines, in a box the keyboard can reach to scroll it', () => {
    // A step's whole output, as the lab passes it on (lab/runtime.py, the gateway's last lines).
    const tail = Array.from({ length: 20 }, (_, i) => `gateway  | waiting for the database (${i + 1})`);
    const long: SetupView = {
      ...labReady,
      status: 'failed',
      error: ['The gateway started but did not answer. Its last lines:', ...tail].join('\n'),
    };
    render(<SetupScreen setup={long} />);
    const error = screen.getByRole('alert');
    expect(error.textContent).toBe(long.error);
    // A box that scrolls is reached with the keyboard too, as each step's lines are.
    expect(error).toHaveAttribute('tabindex', '0');
    // Try again is still there to press.
    expect(screen.getByRole('button', { name: 'Try again' })).toBeEnabled();
  });

  test('Try again sets the lab up again: it posts api/setup, once', async () => {
    vi.mocked(api.setup).mockResolvedValue({ status: 'running' });
    const user = userEvent.setup();
    render(<SetupScreen setup={failed} />);
    const again = screen.getByRole('button', { name: 'Try again' });
    expect(again).toHaveAttribute('type', 'button');
    await user.click(again);
    expect(api.setup).toHaveBeenCalledTimes(1);
  });

  test('a setup the lab refuses says why, in its own words', async () => {
    const said = 'The room is being emptied: wait for it to finish.';
    vi.mocked(api.setup).mockRejectedValue(new ApiError(409, said, '/setup'));
    const pushNotice = vi.fn();
    const user = userEvent.setup();
    render(
      <PushNoticeContext value={pushNotice}>
        <SetupScreen setup={failed} />
      </PushNoticeContext>,
    );
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(pushNotice).toHaveBeenCalledWith(said, 'error');
  });

  test('a lab that went missing after it was up says what is gone, and offers to set it up again', () => {
    // The lab keeps the steps of its last run, each done, with what each ran (engine.py, _apply).
    const gone: SetupView = {
      ...labReady,
      status: 'failed',
      steps: labReady.steps.map((step) => ({ ...step, lines: [`$ the command of ${step.id}`] })),
      error: "The lab's OpenShell gateway is not running. Set the lab up again to bring it back.",
    };
    render(<SetupScreen setup={gone} />);
    expect(screen.getByRole('alert')).toHaveTextContent(gone.error!);
    expect(screen.queryByRole('list', { name: 'What to fix' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeEnabled();
    // Those steps are not what stands now: each shows as not yet run, with nothing of what it
    // ran, until Try again runs them.
    const steps = within(screen.getByRole('list', { name: 'Steps' })).getAllByRole('listitem');
    expect(steps.map((step) => step.dataset.status)).toEqual(gone.steps.map(() => 'waiting'));
    expect(screen.queryByText('Done')).not.toBeInTheDocument();
    expect(screen.queryByText('What it ran')).not.toBeInTheDocument();
    expect(document.body).not.toHaveTextContent('$ the command of');
  });

  test('a setup that failed at a step keeps what the steps before it did, and the failed one', () => {
    const atAStep: SetupView = {
      ...labReady,
      status: 'failed',
      steps: labReady.steps.map((step, i) => ({
        ...step,
        status: i < 3 ? 'done' : i === 3 ? 'failed' : 'waiting',
        lines: i <= 3 ? [`$ the command of ${step.id}`] : [],
      })),
      error: 'The gateway did not start.',
    };
    render(<SetupScreen setup={atAStep} />);
    const steps = within(screen.getByRole('list', { name: 'Steps' })).getAllByRole('listitem');
    expect(steps.map((step) => step.dataset.status)).toEqual([
      'done',
      'done',
      'done',
      'failed',
      'waiting',
      'waiting',
      'waiting',
    ]);
    expect(within(stepNamed('Check this machine')).getByText('What it ran')).toBeInTheDocument();
    expect(stepNamed('Start the gateway')).toHaveTextContent('$ the command of gateway');
  });

  test('while the server still reads the lab, it says so, and offers nothing to press', () => {
    render(<SetupScreen setup={{ status: 'checking', steps: [], checks: [], error: null }} />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Looking at what is on this machine',
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

// jsdom applies no stylesheet, so the stylesheet itself is read, as written.
describe('SetupScreen.css', () => {
  const rule = (selector: string) => {
    const found = stylesheetRules('./SetupScreen.css', import.meta.url).find(
      (each) => each.selector === selector,
    );
    if (found === undefined) throw new Error(`SetupScreen.css has no rule for ${selector}`);
    return found.body;
  };

  test('an error keeps its line breaks, wraps a long word, and scrolls past a height', () => {
    const error = rule('.setup-error');
    expect(declared(error, 'white-space')).toBe('pre-wrap');
    expect(declared(error, 'overflow-wrap')).toBe('anywhere');
    expect(declared(error, 'max-height')).toBe(declared(rule('.setup-lines'), 'max-height'));
    expect(declared(error, 'overflow')).toBe('auto');
    // Reached with the keyboard, it shows where the keyboard is.
    expect(declared(rule('.setup-error:focus-visible'), 'outline')).toBeDefined();
  });
});
