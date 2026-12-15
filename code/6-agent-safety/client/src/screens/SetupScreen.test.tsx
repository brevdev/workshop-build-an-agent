import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { api, ApiError } from '../api/client';
import type { SetupView } from '../api/types';
import { PushNoticeContext } from '../hooks/useApiAction';
import { labReady } from '../test/fixtures';
import { SetupScreen } from './SetupScreen';

vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>();
  return { ...actual, api: { setup: vi.fn() } };
});

beforeEach(() => {
  vi.resetAllMocks();
});

// The lab coming up, as lab/server/engine.py sends it: the first two steps done, the third
// running with the real lines it printed so far, the rest still to come.
const running: SetupView = {
  ...labReady,
  status: 'running',
  steps: labReady.steps.map((step, i) => ({
    ...step,
    status: i < 2 ? 'done' : i === 2 ? 'running' : 'waiting',
    lines:
      i === 0
        ? ['$ docker info --format {{.ServerVersion}}']
        : i === 2
          ? [
              '$ docker pull ghcr.io/nvidia/openshell/gateway:0.1.12',
              '0.1.12: Pulling from nvidia/openshell/gateway',
            ]
          : [],
  })),
};

// A machine that is not ready: the first step failed on two of its checks, each with its fix.
const failed: SetupView = {
  status: 'failed',
  steps: labReady.steps.map((step, i) => ({
    ...step,
    status: i === 0 ? 'failed' : 'waiting',
    lines: [],
  })),
  checks: [
    { id: 'docker', title: 'Docker answers', ok: true, detail: 'Docker 28.1.1', fix: '' },
    {
      id: 'kernel',
      title: 'The kernel is new enough',
      ok: false,
      detail: 'This machine runs Linux 5.15.',
      fix: 'OpenShell needs Linux 6.2 or newer. Use a machine with a newer kernel.',
    },
    {
      id: 'disk',
      title: 'There is room on the disk',
      ok: false,
      detail: '3 GB free.',
      fix: 'Free at least 20 GB, then press Try again.',
    },
  ],
  error:
    'This machine is not ready for the lab: The kernel is new enough; There is room on the disk. Each check that failed says how to fix it.',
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
    expect(images).toHaveTextContent('$ docker pull ghcr.io/nvidia/openshell/gateway:0.1.12');
    expect(images).toHaveTextContent('0.1.12: Pulling from nvidia/openshell/gateway');
    expect(stepNamed('Check this machine')).toHaveTextContent(
      '$ docker info --format {{.ServerVersion}}',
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
    expect(fixes[0]).toHaveTextContent('The kernel is new enough');
    expect(fixes[0]).toHaveTextContent('This machine runs Linux 5.15.');
    expect(fixes[0]).toHaveTextContent(
      'OpenShell needs Linux 6.2 or newer. Use a machine with a newer kernel.',
    );
    expect(fixes[1]).toHaveTextContent('Free at least 20 GB, then press Try again.');
    // A check that passed is no failure.
    expect(screen.queryByText('Docker answers')).not.toBeInTheDocument();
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
    const gone: SetupView = {
      ...labReady,
      status: 'failed',
      error: "The lab's OpenShell gateway is not running. Set the lab up again to bring it back.",
    };
    render(<SetupScreen setup={gone} />);
    expect(screen.getByRole('alert')).toHaveTextContent(gone.error!);
    expect(screen.queryByRole('list', { name: 'What to fix' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeEnabled();
  });

  test('while the server still reads the lab, it says so, and offers nothing to press', () => {
    render(<SetupScreen setup={{ status: 'checking', steps: [], checks: [], error: null }} />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Looking at what is on this machine',
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
