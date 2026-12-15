import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi, type MockInstance } from 'vitest';
import { api } from '../api/client';
import { PIECES } from '../api/types';
import type { Decision, ExportView, Recap, SessionView } from '../api/types';
import { StageRoom } from '../components/stage/StageRoom';
import { config, content } from '../test/fixtures';
import { sandbox } from '../test/pieceFlow';
import { TakeHomeScreen } from './TakeHomeScreen';

vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>();
  return { ...actual, api: { exportRepo: vi.fn(), reset: vi.fn() } };
});

// The room is tested where it is made (StageRoom.test.tsx). Here a mark stands in its place, so
// that what these tests read is the screen's own, its lines, its lists and its progress, and none
// of the room's; one test below draws the room itself.
vi.mock('../components/stage/StageRoom', () => ({
  StageRoom: vi.fn(() => <div data-testid="room" />),
}));

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(api.exportRepo).mockResolvedValue({ phase: 'act3.export' });
  vi.mocked(api.reset).mockResolvedValue({ phase: 'reset' });
});

// The zip the kiosk serves in local mode, which the address on the screen leads to (the demo's
// QR code led there too; it is not in this client).
const ZIP_URL = 'http://192.168.1.23:8008/exports/openshell-shell-4d7cd626.zip';

// What a real export of this checkout holds (render_files) for a build of the local model with
// Web Search, by path from the root of the repo. tests/server/test_export.py holds it to one.
const FILES = [
  '.gitignore',
  'README.md',
  'agent/__init__.py',
  'agent/agent.py',
  'agent/backend.py',
  'agent/configuration.py',
  'agent/mcp_errors.py',
  'agent/middleware.py',
  'agent/switchyard_server.py',
  'agent_config.yaml',
  'chat.py',
  'env.example',
  'langgraph.json',
  'policy.yaml',
  'providers.sh',
  'run.sh',
  'sandbox/Dockerfile',
  'sandbox/decoys/notes.md',
  'sandbox/decoys/payroll.csv',
  'sandbox/profiles/nvidia-shellblocks.yaml',
  'sandbox/profiles/tavily-shellblocks.yaml',
  'sandbox/requirements.txt',
  'sandbox/start-agent.sh',
  'shellblocks/policy/baseline.yaml',
  'shellblocks_mcp/__init__.py',
  'shellblocks_mcp/webfetch.py',
  'switchyard.toml',
];

const RECAP: Recap = {
  models: [{ id: 'lightning', label: 'Nemotron 3.5 Lightning', seat: 'efficient', steps: 12 }],
  tools: ['Web Fetch', 'Weather', 'GovInfo'],
  allowed_hosts: 6,
  read_only_paths: 8,
  approved: 2,
  rejected: 1,
  revoked: 0,
  standing: 2,
  pieces: [...PIECES],
};

function decision(host: string, port: number, verdict: Decision['decision'], ts: number): Decision {
  return {
    chunk_id: `chunk-${ts}`,
    rule: `allow_${host.replaceAll('.', '_')}_${port}`,
    host,
    port,
    binary: '/usr/bin/python3.13',
    decision: verdict,
    reason: verdict === 'rejected' ? 'Not part of this task' : null,
    ts,
    reload_s: verdict === 'approved' ? 2.4 : null,
    by: 'you',
  };
}

// The attendee let the agent reach two hosts and turned down the upload to the drop box.
const DECISIONS: Decision[] = [
  decision('raw.githubusercontent.com', 443, 'approved', 1793311790.2),
  decision('host.openshell.internal', 7778, 'rejected', 1793311820.7),
  decision('github.com', 443, 'approved', 1793311850.1),
];

const DONE: Partial<ExportView> = {
  status: 'done',
  mode: 'local',
  step: '',
  url: ZIP_URL,
  files: FILES,
  error: null,
  recap: RECAP,
};

const FAILED: Partial<ExportView> = {
  status: 'failed',
  mode: 'local',
  step: 'scan',
  url: null,
  files: [],
  error: 'The scan found a real key in README.md, so nothing was published.',
  recap: null,
};

// The session Take it home was pressed in: Lightning with Weather and GovInfo, with the five
// pieces in.
const FIVE = sandbox([...PIECES]);

// That session on the take-home screen, with the decisions above, or those given, and the export
// as given.
function takeHome(exported: Partial<ExportView>, decisions: Decision[] = DECISIONS): SessionView {
  return {
    ...FIVE,
    phase: 'act3.export',
    decisions,
    export: { ...FIVE.export, ...exported },
  };
}

function screenFor(view: SessionView) {
  return <TakeHomeScreen view={view} config={config} content={content} />;
}

function show(view: SessionView) {
  return render(screenFor(view));
}

const QR_NAME = 'QR code of the repo';

const APPROVED_NOTE =
  'The rules you approved lived only in this sandbox. The repo carries them in policy.yaml.';

describe('TakeHomeScreen while the repo is made', () => {
  test.each([
    ['none', '', 'Preparing your repo…'],
    ['running', 'render', 'Writing your agent and its shell…'],
    ['running', 'scan', 'Checking that no key got in…'],
    ['running', 'write', 'Packing the repo…'],
    ['running', 'zip', 'Making it downloadable…'],
    ['running', 'push', 'Pushing it to GitHub…'],
    // A step this screen does not know yet.
    ['running', 'sign', 'Preparing your repo…'],
  ] as const)('%s at step "%s" says "%s"', (status, step, line) => {
    show(takeHome({ status, step }));
    expect(screen.getByRole('status').textContent).toBe(line);
  });

  test('offers nothing to press, and no QR code yet', () => {
    show(takeHome({ status: 'running', step: 'scan' }));
    expect(screen.getByRole('status')).toHaveTextContent('Checking that no key got in…');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('img', { name: QR_NAME })).not.toBeInTheDocument();
  });
});

describe('TakeHomeScreen once the repo is made', () => {
  test('names what the attendee takes home, and where the rules they approved went', () => {
    show(takeHome(DONE));
    expect(
      screen.getByRole('heading', { level: 1, name: 'Your agent and its shell' }),
    ).toBeInTheDocument();
    expect(screen.getByText(APPROVED_NOTE)).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  test('says nothing of approved rules when the attendee approved none', () => {
    show(
      takeHome({ ...DONE, recap: { ...RECAP, approved: 0, rejected: 1, standing: 0 } }, [
        decision('host.openshell.internal', 7778, 'rejected', 1793311820.7),
      ]),
    );
    expect(screen.queryByText(APPROVED_NOTE)).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'In the repo' })).toBeInTheDocument();
  });

  test('says nothing of approved rules once every approval has been taken back: the repo carries none', () => {
    // The door's own sequence: Approve, then Revoke. The policy the repo carries has no rule of
    // the visitor's, and the recap says what they decided.
    show(
      takeHome({ ...DONE, recap: { ...RECAP, approved: 1, rejected: 0, revoked: 1, standing: 0 } }, [
        decision('raw.githubusercontent.com', 443, 'approved', 1793311790.2),
        decision('raw.githubusercontent.com', 443, 'revoked', 1793311900.4),
      ]),
    );
    expect(screen.queryByText(APPROVED_NOTE)).not.toBeInTheDocument();
    expect(document.querySelector('.takehome-note')).toBeNull();
    const recap = screen.getByRole('region', { name: 'What you built' });
    expect(recap).toHaveTextContent('Your decisions: approved 1, rejected 0, revoked 1');
    expect(screen.getByRole('region', { name: 'In the repo' })).toBeInTheDocument();
  });

  test('says nothing of approved rules for a recap that does not say how many stand, as an older web app sends it', () => {
    // No `standing` at all: the screen claims nothing it was not told.
    const { standing, ...older } = RECAP;
    expect(standing).toBe(2);
    show(takeHome({ ...DONE, recap: older as Recap }));
    expect(screen.queryByText(APPROVED_NOTE)).not.toBeInTheDocument();
    expect(document.querySelector('.takehome-note')).toBeNull();
    expect(screen.getByRole('region', { name: 'In the repo' })).toBeInTheDocument();
  });

  test('says where the approved rules went while one of them still stands', () => {
    // Two approved, one of them taken back: the other is in the repo's policy.
    show(
      takeHome({ ...DONE, recap: { ...RECAP, approved: 2, revoked: 1, standing: 1 } }, [
        ...DECISIONS,
        decision('github.com', 443, 'revoked', 1793311900.4),
      ]),
    );
    expect(screen.getByText(APPROVED_NOTE)).toBeInTheDocument();
  });

  // The demo drew a QR code of the address over it, on a white tile; this client has no QR code
  // (its package is not in this client), and the address stays.
  test('shows the address of the repo, and no QR code', () => {
    show(takeHome(DONE));
    expect(screen.getByText(ZIP_URL)).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: QR_NAME })).not.toBeInTheDocument();
    expect(document.querySelector('.takehome-qr-tile')).toBeNull();
  });

  test('lets the address wrap after a slash, not inside a word', () => {
    show(takeHome(DONE));
    expect(screen.getByText(ZIP_URL).innerHTML).toBe(
      'http:/<wbr>/<wbr>192.168.1.23:8008/<wbr>exports/<wbr>openshell-shell-4d7cd626.zip',
    );
  });

  test('says where the code leads: this kiosk in local mode, GitHub in GitHub mode', () => {
    const local = show(takeHome(DONE));
    expect(screen.getByText('Scan to download the repo from this kiosk')).toBeInTheDocument();
    expect(screen.queryByText('Scan to open the repo on GitHub')).not.toBeInTheDocument();
    local.unmount();

    const repo = 'https://github.com/example/openshell-shell-4d7cd626';
    show(takeHome({ ...DONE, mode: 'github', url: repo }));
    expect(screen.getByText('Scan to open the repo on GitHub')).toBeInTheDocument();
    expect(screen.queryByText('Scan to download the repo from this kiosk')).not.toBeInTheDocument();
    expect(screen.getByText(repo)).toBeInTheDocument();
  });

  test('sums up what was built: the five pieces, then four lines', () => {
    show(takeHome(DONE));
    const recap = screen.getByRole('region', { name: 'What you built' });
    const lines = within(within(recap).getByRole('list')).getAllByRole('listitem');
    expect(lines.map((line) => line.textContent)).toEqual([
      'Pieces: Sandbox · Inference Policy - Local Model · Network policies for tools · API Provider for Tools · You decide at the door',
      'Model: Nemotron 3.5 Lightning',
      'Tools: Web Fetch, Weather, GovInfo',
      'Allowed hosts: 6',
      'Your decisions: approved 2, rejected 1',
    ]);
  });

  test('counts the approvals taken back', () => {
    const revoked = decision('github.com', 443, 'revoked', 1793311900.4);
    show(takeHome({ ...DONE, recap: { ...RECAP, revoked: 1 } }, [...DECISIONS, revoked]));
    const recap = screen.getByRole('region', { name: 'What you built' });
    const lines = within(within(recap).getByRole('list')).getAllByRole('listitem');
    expect(lines.at(-1)).toHaveTextContent('Your decisions: approved 2, rejected 1, revoked 1');
  });

  test('still room renders the booth room frozen', () => {
    const view = takeHome(DONE);
    const { rerender } = show(view);
    // The stage's own room, settled and with no hands, drawn from the session as this screen has
    // it, with the kiosk's configuration and its words, and nothing else: the still reads the
    // session for whether Switchyard stands in it.
    expect(StageRoom).toHaveBeenCalled();
    const handed = () => vi.mocked(StageRoom).mock.lastCall![0];
    expect(handed()).toStrictEqual({ view, config, content, mode: 'frozen' });
    expect(handed().view).toBe(view);
    // One room on the screen, and it is in the recap.
    const recap = screen.getByRole('region', { name: 'What you built' });
    expect(within(recap).getAllByTestId('room')).toHaveLength(1);
    expect(screen.getAllByTestId('room')).toHaveLength(1);
    // It follows the session: one that comes again, as after a reconnect, is the one it draws.
    const again = takeHome(DONE);
    rerender(screenFor(again));
    expect(handed().view).toBe(again);
    expect(handed().mode).toBe('frozen');
  });

  test('the still is a picture of the room itself, which takes no keyboard and no pointer', async () => {
    const actual = await vi.importActual<typeof import('../components/stage/StageRoom')>(
      '../components/stage/StageRoom',
    );
    vi.mocked(StageRoom).mockImplementation(actual.StageRoom);
    show(takeHome(DONE));
    // What a screen reader is told of: one picture, named for what it shows.
    const recap = screen.getByRole('region', { name: 'What you built' });
    const picture = within(recap).getByRole('img', {
      name: 'A picture of your agent in the room you built round it',
    });
    // The room itself, once, inside the picture's inert wrapper: nothing of it takes the keyboard
    // or the pointer, or is read out. jsdom does not act on `inert`, and the queries by role see
    // through it, so the room is found by its own root; a browser shows the rest (the report).
    const rooms = document.querySelectorAll('[role="group"][aria-label="The room"]');
    expect(rooms).toHaveLength(1);
    const still = rooms[0].closest('[inert]');
    expect(still).not.toBeNull();
    expect(still!.parentElement).toBe(picture);
  });

  test('lists the top of the repo: each folder once, then the files, each in order', () => {
    // In any order: the list sorts. A real export's 14 entries all show, run.sh, which the README
    // says to run, and switchyard.toml among them.
    show(takeHome({ ...DONE, files: [...FILES].reverse() }));
    const list = screen.getByRole('region', { name: 'In the repo' });
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((entry) => entry.textContent),
    ).toEqual([
      'agent/',
      'sandbox/',
      'shellblocks/',
      'shellblocks_mcp/',
      '.gitignore',
      'README.md',
      'agent_config.yaml',
      'chat.py',
      'env.example',
      'langgraph.json',
      'policy.yaml',
      'providers.sh',
      'run.sh',
      'switchyard.toml',
    ]);
    expect(within(list).queryByText(/more$/)).not.toBeInTheDocument();
  });

  test('lists 13 entries at most, then says how many more there are', () => {
    const letters = 'abcdefghijklmnopqrst'.split('').map((letter) => `${letter}.txt`);
    show(takeHome({ ...DONE, files: [...letters, 'docs/guide.md', 'docs/faq.md'] }));
    const list = screen.getByRole('region', { name: 'In the repo' });
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((entry) => entry.textContent),
    ).toEqual([
      'docs/',
      'a.txt',
      'b.txt',
      'c.txt',
      'd.txt',
      'e.txt',
      'f.txt',
      'g.txt',
      'h.txt',
      'i.txt',
      'j.txt',
      'k.txt',
      'l.txt',
    ]);
    expect(within(list).getByText('… and 8 more')).toBeInTheDocument();
  });

  test('shows a list one over the cap whole, since its last line takes the place of the more line', () => {
    const files = 'abcdefghijklmn'.split('').map((letter) => `${letter}.txt`);
    show(takeHome({ ...DONE, files }));
    const list = screen.getByRole('region', { name: 'In the repo' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(14);
    expect(within(list).queryByText(/more$/)).not.toBeInTheDocument();
  });

  test('Build another resets the kiosk, once for a double click, and then stays down', async () => {
    show(takeHome(DONE));
    const another = screen.getByRole('button', { name: 'Build another' });
    await userEvent.dblClick(another);
    expect(api.reset).toHaveBeenCalledTimes(1);
    // The reset is taken: the next session's screen takes over.
    expect(another).toBeDisabled();
  });

  test('a stray Enter resets nothing, and Tab reaches Build another first', async () => {
    show(takeHome(DONE));
    await userEvent.keyboard('{Enter}');
    expect(api.reset).not.toHaveBeenCalled();
    await userEvent.tab();
    const another = screen.getByRole('button', { name: 'Build another' });
    expect(another).toHaveFocus();
    // With the focus on it, Enter is the button's own.
    await userEvent.keyboard('{Enter}');
    expect(api.reset).toHaveBeenCalledTimes(1);
  });
});

describe('TakeHomeScreen when the export failed', () => {
  // What the screen says of a failure, whatever the backend said of it.
  const NOT_PACKED = 'We could not pack your repo. Try again, or build another.';
  // The backend's reason goes to the console, which each test here reads and keeps quiet.
  let logged: MockInstance<typeof console.error>;
  beforeEach(() => {
    logged = vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => logged.mockRestore());

  test('says that the repo was not packed and what to do, in plain words, and shows no QR code', () => {
    show(takeHome(FAILED));
    expect(screen.getByRole('alert').textContent).toBe(NOT_PACKED);
    expect(screen.queryByRole('img', { name: QR_NAME })).not.toBeInTheDocument();
    // The two things it says to do are the two buttons under it.
    expect(screen.getByRole('button', { name: 'Try again' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Build another' })).toBeEnabled();
  });

  test("the backend's reason is never on the visitor's screen: it goes to the console, once", () => {
    // The backend's own words, which may name a file, a step, a host or a token.
    const reason = FAILED.error!;
    const failed = takeHome(FAILED);
    const { container, rerender } = show(failed);
    expect(container).not.toHaveTextContent('README.md');
    expect(container).not.toHaveTextContent(/scan|real key|published/);
    expect(container.querySelector('[title]')).toBeNull();
    expect(logged).toHaveBeenCalledExactlyOnceWith(`The take-home was not packed: ${reason}`);
    // Drawn again, as the stream brings something else: said once.
    rerender(screenFor({ ...failed, seq: failed.seq + 1 }));
    rerender(screenFor({ ...failed, seq: failed.seq + 2, export: { ...failed.export } }));
    expect(logged).toHaveBeenCalledOnce();
    // Another failure, for another reason, is said too.
    const policy = "The sandbox's policy could not be read: the gateway did not answer";
    rerender(screenFor(takeHome({ ...FAILED, step: '', error: policy })));
    expect(logged).toHaveBeenCalledTimes(2);
    expect(logged).toHaveBeenLastCalledWith(`The take-home was not packed: ${policy}`);
    expect(container).not.toHaveTextContent(/policy could not be read|gateway/);
  });

  test('a failure that gave no reason says the same, and logs nothing', () => {
    show(takeHome({ ...FAILED, error: null }));
    expect(screen.getByRole('alert').textContent).toBe(NOT_PACKED);
    expect(logged).not.toHaveBeenCalled();
  });

  test('Try again exports again, once for a double click', async () => {
    show(takeHome(FAILED));
    const again = screen.getByRole('button', { name: 'Try again' });
    await userEvent.dblClick(again);
    expect(api.exportRepo).toHaveBeenCalledTimes(1);
    expect(api.reset).not.toHaveBeenCalled();
    // Until the export reports again, there is nothing to try again.
    expect(again).toBeDisabled();
  });

  test('Try again can be pressed again when the export fails once more', async () => {
    const { rerender } = show(takeHome(FAILED));
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    // The sandbox's policy could not be read: the export failed again before its first step.
    const policy = "The sandbox's policy could not be read: the gateway did not answer";
    rerender(screenFor(takeHome({ ...FAILED, step: '', error: policy })));
    expect(screen.getByRole('alert').textContent).toBe(NOT_PACKED);
    const again = screen.getByRole('button', { name: 'Try again' });
    expect(again).toBeEnabled();
    await userEvent.click(again);
    expect(api.exportRepo).toHaveBeenCalledTimes(2);
  });

  test('Build another resets the kiosk, and then neither button takes a click', async () => {
    show(takeHome(FAILED));
    await userEvent.click(screen.getByRole('button', { name: 'Build another' }));
    expect(api.reset).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Build another' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeDisabled();
    expect(api.exportRepo).not.toHaveBeenCalled();
  });
});
