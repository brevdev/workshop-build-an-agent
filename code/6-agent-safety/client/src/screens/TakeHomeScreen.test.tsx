import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { api } from '../api/client';
import { PIECES } from '../api/types';
import type { Decision, ExportView, Recap, SessionView } from '../api/types';
import { StageRoom } from '../components/stage/StageRoom';
import { config, content } from '../test/fixtures';
import { sandbox } from '../test/pieceFlow';
import { declared, stylesheetRules } from '../test/stylesheets';
import { TakeHomeScreen } from './TakeHomeScreen';

vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>();
  return { ...actual, api: { exportRepo: vi.fn(), back: vi.fn(), reset: vi.fn() } };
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
  vi.mocked(api.back).mockResolvedValue({ phase: 'act2.run' });
  vi.mocked(api.reset).mockResolvedValue({ phase: 'reset' });
});

// Where the lab says the files are (lab/server/engine.py, export): its room/ folder, as a path on
// this machine. The screen does not show it: the files' own paths say where they are.
const ROOM = '/project/code/6-agent-safety/room';

// What the lab's export lists (lab/server/takehome.py, files): every file in room/, by its path
// from the module's folder: the YAML the learner's code returned, a file for each piece, and the
// log of every command that put a piece in.
const FILES = [
  'room/1-sandbox-policy.yaml',
  'room/2-model-profile.yaml',
  'room/3-policy-with-tools.yaml',
  'room/4-search-profile.yaml',
  'room/commands.log',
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
  url: ROOM,
  files: FILES,
  error: null,
  recap: RECAP,
};

// The lab's own words for why it failed, already masked by it: the problem itself, as Python
// says it (lab/server/engine.py, export: shell.mask(str(problem))).
const FAILED: Partial<ExportView> = {
  status: 'failed',
  mode: 'local',
  step: '',
  url: null,
  files: [],
  error: "[Errno 13] Permission denied: '/project/code/6-agent-safety/room'",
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

// What Start over removes, said beside it (lab/pieces.py, reset): the room's files go with it.
const START_OVER_NOTE = 'Start over takes the sandbox down and empties room/. Your room.py stays.';

// Where the rules approved at the door are, by the learner or by their review_request(): in the
// sandbox's policy, which OpenShell holds, and in none of the files in room/.
const APPROVED_NOTE = "The hosts approved at the door are in the sandbox's policy, not in these files.";

describe('TakeHomeScreen while the files are gathered', () => {
  test.each([
    ['none', '', 'Getting your files ready…'],
    // The lab's one step: it reads what the pieces wrote, what OpenShell holds, and room/.
    ['running', 'scan', 'Reading what your code wrote…'],
    // A step this screen does not know.
    ['running', 'sign', 'Getting your files ready…'],
  ] as const)('%s at step "%s" says "%s"', (status, step, line) => {
    show(takeHome({ status, step }));
    expect(screen.getByRole('status').textContent).toBe(line);
  });

  test('says nothing of a repo, a key check or GitHub, none of which the lab does', () => {
    for (const step of ['', 'scan', 'render', 'write', 'zip', 'push']) {
      const { container, unmount } = show(takeHome({ status: 'running', step }));
      expect(container.textContent, step).not.toMatch(/repo|key|GitHub|download/i);
      unmount();
    }
  });

  test('offers nothing to press, and no QR code', () => {
    show(takeHome({ status: 'running', step: 'scan' }));
    expect(screen.getByRole('status')).toHaveTextContent('Reading what your code wrote…');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('img', { name: QR_NAME })).not.toBeInTheDocument();
  });
});

describe('TakeHomeScreen once the files are gathered', () => {
  test('names what the attendee takes home, and where the rules they approved went', () => {
    show(takeHome(DONE));
    expect(
      screen.getByRole('heading', { level: 1, name: 'Your agent and its sandbox' }),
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
    expect(screen.getByRole('region', { name: 'Files to keep' })).toBeInTheDocument();
  });

  test('says nothing of approved rules once every approval has been taken back: none stands', () => {
    // The door's own sequence: Approve, then Revoke. The sandbox's policy has no rule of the
    // visitor's left, and the recap says what they decided.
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
    expect(screen.getByRole('region', { name: 'Files to keep' })).toBeInTheDocument();
  });

  test('says nothing of approved rules for a recap that does not say how many stand, as an older web app sends it', () => {
    // No `standing` at all: the screen claims nothing it was not told.
    const { standing, ...older } = RECAP;
    expect(standing).toBe(2);
    show(takeHome({ ...DONE, recap: older as Recap }));
    expect(screen.queryByText(APPROVED_NOTE)).not.toBeInTheDocument();
    expect(document.querySelector('.takehome-note')).toBeNull();
    expect(screen.getByRole('region', { name: 'Files to keep' })).toBeInTheDocument();
  });

  test('says where the approved rules are while one of them still stands', () => {
    // Two approved, one of them taken back: the other is in the sandbox's policy.
    show(
      takeHome({ ...DONE, recap: { ...RECAP, approved: 2, revoked: 1, standing: 1 } }, [
        ...DECISIONS,
        decision('github.com', 443, 'revoked', 1793311900.4),
      ]),
    );
    expect(screen.getByText(APPROVED_NOTE)).toBeInTheDocument();
  });

  // The demo drew a QR code of a download's address, with a line saying to scan it. The lab's
  // files are on this machine already: there is nothing to scan, and no address to show.
  test('shows no address, no QR code and nothing to scan', () => {
    const { container } = show(takeHome(DONE));
    expect(container).not.toHaveTextContent(ROOM);
    expect(screen.queryByRole('img', { name: QR_NAME })).not.toBeInTheDocument();
    expect(container.querySelector('.takehome-qr, .takehome-url, .takehome-scan')).toBeNull();
    expect(container).not.toHaveTextContent(/scan|download|GitHub|kiosk/i);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  test('is done once the recap is there, whether or not the lab named a folder', () => {
    const named = show(takeHome({ ...DONE, url: null }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'What you built' })).toBeInTheDocument();
    const files = screen.getByRole('region', { name: 'Files to keep' });
    expect(within(files).getAllByRole('listitem')).toHaveLength(FILES.length);
    named.unmount();
    // With no recap yet it is not done: the files are still being gathered.
    show(takeHome({ ...DONE, recap: null }));
    expect(screen.getByRole('status')).toHaveTextContent('Getting your files ready…');
  });

  test('sums up what was built: the five pieces, then four lines', () => {
    show(takeHome(DONE));
    const recap = screen.getByRole('region', { name: 'What you built' });
    const lines = within(within(recap).getByRole('list')).getAllByRole('listitem');
    expect(lines.map((line) => line.textContent)).toEqual([
      'Pieces: Sandbox · Model access · Tool rules · Keys stay outside · You at the door',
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

  test('lists every file the lab found in room/, by its path, in order', () => {
    // In any order: the list sorts. Each file is named whole, so that it can be found.
    show(takeHome({ ...DONE, files: [...FILES].reverse() }));
    const list = screen.getByRole('region', { name: 'Files to keep' });
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((entry) => entry.textContent),
    ).toEqual(FILES);
    expect(within(list).queryByText(/more$/)).not.toBeInTheDocument();
  });

  test('lists 13 entries at most, then says how many more there are', () => {
    const yaml = Array.from({ length: 20 }, (_, i) => `room/${String(i + 1).padStart(2, '0')}.yaml`);
    show(takeHome({ ...DONE, files: ['room/commands.log', ...yaml] }));
    const list = screen.getByRole('region', { name: 'Files to keep' });
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((entry) => entry.textContent),
    ).toEqual(yaml.slice(0, 13));
    expect(within(list).getByText('… and 8 more')).toBeInTheDocument();
  });

  test('shows a list one over the cap whole, since its last line takes the place of the more line', () => {
    const files = 'abcdefghijklmn'.split('').map((letter) => `room/${letter}.yaml`);
    show(takeHome({ ...DONE, files }));
    const list = screen.getByRole('region', { name: 'Files to keep' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(14);
    expect(within(list).queryByText(/more$/)).not.toBeInTheDocument();
  });

  test('Start over empties the room, once for a double click, and then stays down', async () => {
    show(takeHome(DONE));
    const over = screen.getByRole('button', { name: 'Start over' });
    expect(over).toHaveAttribute('type', 'button');
    await userEvent.dblClick(over);
    expect(api.reset).toHaveBeenCalledTimes(1);
    // The reset is taken: the next session's screen takes over.
    expect(over).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Back to the room' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Build another' })).not.toBeInTheDocument();
  });

  test('says before Start over what it removes: the sandbox and room/, and not room.py', () => {
    show(takeHome(DONE));
    const note = screen.getByText(START_OVER_NOTE);
    const over = screen.getByRole('button', { name: 'Start over' });
    expect(note.compareDocumentPosition(over) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0);
  });

  test('Back to the room goes back to the room as it was, once for a double click', async () => {
    show(takeHome(DONE));
    const back = screen.getByRole('button', { name: 'Back to the room' });
    expect(back).toHaveAttribute('type', 'button');
    await userEvent.dblClick(back);
    expect(api.back).toHaveBeenCalledTimes(1);
    expect(api.reset).not.toHaveBeenCalled();
    // The room's screen takes over: nothing else is taken meanwhile.
    expect(back).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Start over' })).toBeDisabled();
  });

  test('a stray Enter resets nothing, and Tab reaches Back to the room first', async () => {
    show(takeHome(DONE));
    await userEvent.keyboard('{Enter}');
    expect(api.reset).not.toHaveBeenCalled();
    expect(api.back).not.toHaveBeenCalled();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Back to the room' })).toHaveFocus();
    await userEvent.tab();
    const another = screen.getByRole('button', { name: 'Start over' });
    expect(another).toHaveFocus();
    // With the focus on it, Enter is the button's own.
    await userEvent.keyboard('{Enter}');
    expect(api.reset).toHaveBeenCalledTimes(1);
  });
});

describe('TakeHomeScreen when the export failed', () => {
  // What the screen says of a failure, over the lab's own words for it.
  const NOT_GATHERED = 'Your files could not be gathered. Try again, or go back to the room.';

  test('says that the files were not gathered and what to do, in plain words, and shows no QR code', () => {
    show(takeHome(FAILED));
    expect(screen.getByRole('alert')).toHaveTextContent(NOT_GATHERED);
    expect(screen.queryByRole('img', { name: QR_NAME })).not.toBeInTheDocument();
    // The things it says to do are the buttons under it, and Start over after them.
    expect(screen.getByRole('button', { name: 'Try again' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Back to the room' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Start over' })).toBeEnabled();
  });

  test('Back to the room leaves the failed take-home for the room', async () => {
    show(takeHome(FAILED));
    await userEvent.click(screen.getByRole('button', { name: 'Back to the room' }));
    expect(api.back).toHaveBeenCalledTimes(1);
    expect(api.exportRepo).not.toHaveBeenCalled();
    expect(api.reset).not.toHaveBeenCalled();
  });

  test("the lab's reason shows in full, in its own words, which the lab has masked", () => {
    const failed = takeHome(FAILED);
    const { rerender } = show(failed);
    const alert = screen.getByRole('alert');
    const words = alert.querySelector('pre')!;
    expect(words.textContent).toBe(FAILED.error);
    // It scrolls past its height: the keyboard reaches it too, and it is named for what it holds.
    expect(words).toHaveAttribute('tabindex', '0');
    expect(words).toHaveAttribute('aria-label', 'Why your files could not be gathered');
    // Another failure, for another reason, says that one.
    const other = "[Errno 5] Input/output error: '/project/code/6-agent-safety/room/1-sandbox-policy.yaml'";
    rerender(screenFor(takeHome({ ...FAILED, error: other })));
    expect(screen.getByRole('alert').querySelector('pre')!.textContent).toBe(other);
  });

  test('a failure that gave no reason says the same, with no empty box', () => {
    show(takeHome({ ...FAILED, error: null }));
    expect(screen.getByRole('alert').textContent).toBe(NOT_GATHERED);
    expect(screen.getByRole('alert').querySelector('pre')).toBeNull();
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
    // The export failed again, for another reason.
    const other = "[Errno 5] Input/output error: '/project/code/6-agent-safety/room/1-sandbox-policy.yaml'";
    rerender(screenFor(takeHome({ ...FAILED, error: other })));
    expect(screen.getByRole('alert')).toHaveTextContent(NOT_GATHERED);
    const again = screen.getByRole('button', { name: 'Try again' });
    expect(again).toBeEnabled();
    await userEvent.click(again);
    expect(api.exportRepo).toHaveBeenCalledTimes(2);
  });

  test('Start over empties the room, and then neither button takes a click', async () => {
    show(takeHome(FAILED));
    await userEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(api.reset).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Start over' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeDisabled();
    expect(api.exportRepo).not.toHaveBeenCalled();
  });
});

// jsdom applies no stylesheet, so the stylesheet itself is read, as written.
describe('TakeHomeScreen.css', () => {
  const rule = (selector: string) => {
    const found = stylesheetRules('./TakeHomeScreen.css', import.meta.url).find(
      (each) => each.selector === selector,
    );
    if (found === undefined) throw new Error(`TakeHomeScreen.css has no rule for ${selector}`);
    return found.body;
  };

  test("the lab's reason keeps its lines, wraps a long path, scrolls, and shows where the keyboard is", () => {
    const reason = rule('.takehome-reason');
    expect(declared(reason, 'white-space')).toBe('pre-wrap');
    expect(declared(reason, 'overflow-wrap')).toBe('anywhere');
    expect(declared(reason, 'overflow')).toBe('auto');
    expect(declared(rule('.takehome-reason:focus-visible'), 'outline')).toBeDefined();
  });
});
