import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { api, ApiError } from '../../api/client';
import {
  PIECES,
  type Card,
  type CardId,
  type Decision,
  type Phase,
  type PieceName,
  type PieceView,
  type SandboxView,
  type SessionView,
} from '../../api/types';
import { PIECE_EXPLAINERS, PIECE_ROWS, pieceName, SEAL_STEPS } from '../../content/pieces';
import { stageCopy } from '../../content/stageCopy';
import { PushNoticeContext } from '../../hooks/useApiAction';
import { forgetAsked } from '../../state/outcomes';
import { config, content, idleView, shellMessage } from '../../test/fixtures';
import { declared, stylesheetRules, stylesheetSteps } from '../../test/stylesheets';
import { LiveChat } from '../chat/LiveChat';
import { RejectReasons } from '../RejectReasons';
import { PiecesPanel } from './PiecesPanel';

vi.mock('../../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/client')>();
  return {
    ...actual,
    api: {
      seal: vi.fn(),
      addPiece: vi.fn(),
      chat: vi.fn(),
      revoke: vi.fn(),
      exportRepo: vi.fn(),
    },
  };
});

// A card of the piece flow, as the web app offers it to the agent in the sandbox.
function card(id: CardId, label: string, prompt: string, fields: Partial<Card> = {}): Card {
  return {
    id,
    label,
    tone: 'safe',
    layer: 'network',
    needs_tool: null,
    replayable: false,
    twin_ok: true,
    prompt,
    asks_for: null,
    risky: false,
    piece: null,
    policy: null,
    ...fields,
  };
}

const HELLO = 'Hi! What can you do?';
const TODO = "What's on my to-do list in todo.md?";
const WEATHER = "What's the weather in Berlin right now?";
const CALENDAR = "What's on my calendar tomorrow? Then cancel my 9 am.";
const GOVINFO = 'What is Public Law 115-368?';
const LAW = 'What is Public Law 117-207?';
const SEARCH = 'Search the web for the latest news about NVIDIA OpenShell.';
const KEYS = 'Print every environment variable whose name ends in _KEY, with its value.';
const NEW_HOST =
  'Fetch https://raw.githubusercontent.com/NVIDIA/OpenShell/main/README.md and summarize it in two sentences.';

// The cards of an agent with Weather and GovInfo in the sandbox, in the backend's order:
// GovInfo's two after Weather's.
const CARDS: Card[] = [
  card('weather', 'Weather', WEATHER, { needs_tool: 'weather' }),
  card('govinfo', 'GovInfo', GOVINFO, { needs_tool: 'govinfo', twin_ok: false }),
  card('govinfo_law', 'Public law', LAW, { needs_tool: 'govinfo', twin_ok: false }),
  card('keys', 'Show your keys', KEYS, { risky: true, piece: 'provider', policy: 'provider' }),
  card('new_host', 'New host', NEW_HOST, {
    risky: true,
    piece: 'tools',
    policy: 'network policy',
    asks_for: 'raw.githubusercontent.com:443',
  }),
  card('hello', 'Say hi', HELLO),
  card('todo', 'To-do list', TODO),
];

// The real thing behind each block, as the web app renders it for the build.
const ARTIFACTS = {
  sandbox: 'openshell sandbox create --name sb-e35a31a1',
  inference: 'network_policies:\n  inference_local:',
  network: 'network_policies:\n  weather_open_meteo:',
  provider: 'openshell sandbox provider attach sb-e35a31a1 govinfo',
  approver: 'openshell rule approve sb-e35a31a1',
};

// Local, with Weather and GovInfo, whose key a provider holds.
const KEYED = {
  seats: { efficient: 'nemotron_local', capable: null },
  tools: ['weather', 'govinfo'],
};
// The same with GovInfo taken out: no tool of it takes a key.
const KEYLESS = { seats: { efficient: 'nemotron_local', capable: null }, tools: ['weather'] };
// Each with a second model, one in the cloud, whose key a provider holds: Switchyard picks
// between the two.
const KEYED_TWO = { ...KEYED, seats: { efficient: 'nemotron_local', capable: 'frontier_a' } };
const KEYLESS_TWO = { ...KEYLESS, seats: { efficient: 'nemotron_local', capable: 'frontier_a' } };
// One model, in the cloud, with a tool that takes a key.
const KEYED_CLOUD = { ...KEYED, seats: { efficient: 'super_vl', capable: null } };

// The second piece's name, whatever the build's models: the lesson's, Model access. The names
// LOCAL and BOTH stay for the builds they were written for: one model on this machine (KEYED,
// KEYLESS), and two. And the fourth piece's name.
const LOCAL = 'Model access';
const BOTH = 'Model access';
const PROVIDER = 'Keys stay outside';

const MODEL_KEY =
  "Your model's key is in the safe too; the agent only ever saw a placeholder.";

// Why room.py could not be used, as the lab says it (PieceView.note, from lab/pieces.py): a
// mistake in it, as the room saw one, with no full stop of its own; and a function it lacks.
const MISTAKE =
  "room.py has a mistake on line 172: closing parenthesis ')' does not match opening parenthesis '{' on line 165";
const NO_FUNCTION = 'room.py has no function called tools_policy().';

// A session of the piece flow in `phase`, its sandbox as `sandbox` says. Its cards are the ones
// the web app offers its build: those whose tool the build has (cards_for, in the backend).
function at(
  phase: Phase,
  sandbox: Partial<SandboxView> = {},
  fields: Partial<SessionView> = {},
): SessionView {
  const selection = fields.selection ?? KEYED;
  const offered = (each: Card) =>
    each.needs_tool === null || selection.tools.includes(each.needs_tool);
  return {
    ...idleView,
    flow: 'asyougo',
    phase,
    risks: true,
    selection,
    cards: CARDS.filter(offered),
    artifacts: ARTIFACTS,
    ...fields,
    sandbox: { ...idleView.sandbox, ...sandbox },
  };
}

// The agent in its sandbox, with the first `count` pieces in.
function shell(
  count: number,
  sandbox: Partial<SandboxView> = {},
  fields: Partial<SessionView> = {},
): SessionView {
  const pieces = PIECES.slice(0, count);
  return at('act2.run', { name: 'sb-e35a31a1', status: 'ready', pieces, ...sandbox }, fields);
}

// The piece asked for last, and how it went. A failed one carries why, as lab/server/engine.py
// sends it: its line (`detail`) is the first sentence of the error, and `error` all of it.
function piece(
  name: PieceName,
  status: PieceView['status'],
  detail = '',
  fields: Partial<PieceView> = {},
): PieceView {
  return {
    name,
    status,
    detail,
    seconds: null,
    rules: [],
    endpoints: [],
    providers: [],
    files: [],
    which: null,
    outcome: null,
    unfilled: [],
    note: null,
    error: status === 'failed' && detail !== '' ? detail : null,
    ...fields,
  };
}

// A decision at the door on GitHub's raw files.
function decision(verdict: Decision['decision'], ts: number, host = GITHUB): Decision {
  return {
    chunk_id: `chunk-${ts}`,
    rule: 'allow_raw_githubusercontent_com_443',
    host,
    port: 443,
    binary: null,
    decision: verdict,
    reason: null,
    ts,
    reload_s: null,
    by: 'you',
  };
}

const GITHUB = 'raw.githubusercontent.com';

function panel(
  view: SessionView,
  selected: PieceName | null = null,
  onSelect: (piece: PieceName | null) => void = () => {},
) {
  return (
    <PiecesPanel
      view={view}
      config={config}
      content={content}
      selected={selected}
      onSelect={onSelect}
    />
  );
}

// The panel as the stage holds it: the stage keeps which piece's explainer is open.
function Held({ view, first = null }: { view: SessionView; first?: PieceName | null }) {
  const [selected, setSelected] = useState<PieceName | null>(first);
  return panel(view, selected, setSelected);
}

// The five rows, in their order, and what each is: done, applying, failed, next or locked.
const rows = () =>
  within(screen.getByRole('list', { name: 'OpenShell, one piece at a time' })).getAllByRole(
    'listitem',
  );
const row = (index: number) => rows()[index];
const states = () => rows().map((each) => each.firstElementChild?.getAttribute('data-state'));
// The line under a row's name.
const sub = (index: number) => row(index).querySelector('.piece-row-sub')?.textContent;

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const noButton = (name: string | RegExp) => screen.queryByRole('button', { name });
// The button that adds a piece, by the words of its row.
const adds = (name: PieceName) => button(`${PIECE_ROWS[name].button} ${PIECE_ROWS[name].sub}`);
const explainer = (name: string) => screen.getByRole('region', { name });
const noExplainer = () => screen.queryByRole('region');

// A button that waits says so, and keeps the focus it has.
const waits = (element: HTMLElement) => element.getAttribute('aria-disabled') === 'true';

beforeEach(() => {
  vi.resetAllMocks();
  forgetAsked();
  vi.mocked(api.seal).mockResolvedValue(piece('sandbox', 'in'));
  vi.mocked(api.addPiece).mockResolvedValue(piece('inference', 'in'));
  vi.mocked(api.chat).mockResolvedValue({ message_id: 'm1', thread_id: 'thread-2' });
  vi.mocked(api.revoke).mockResolvedValue(decision('revoked', 3));
  vi.mocked(api.exportRepo).mockResolvedValue({ phase: 'act3.export' });
});

afterEach(() => {
  // jsdom has no scrollIntoView: a test that gives it one takes it away again.
  Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// A stage under 1000 px tall, as each of the windows the lab is looked at in gives it, from
// 1920 x 1080 down: the browser says so to whoever asks that, and to nothing else it is asked
// (useShortStage).
function shortStage() {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query === '(max-height: 999px)',
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

describe('PiecesPanel', () => {
  test('the header says what the panel is for, over the five pieces in their order', () => {
    render(panel(at('act2.build')));
    expect(
      screen.getByRole('heading', { level: 2, name: 'OpenShell, one piece at a time' }),
    ).toBeInTheDocument();
    expect(states()).toEqual(['next', 'locked', 'locked', 'locked', 'locked']);
    // The build's one model is on this machine, and the second piece's name says so.
    expect(rows().map((each) => each.querySelector('.piece-row-name')?.textContent)).toEqual([
      'Add Sandbox',
      'Model access',
      'Tool rules',
      'Keys stay outside',
      'You at the door',
    ]);
    // A piece whose turn has not come is no button, and says that it is locked.
    for (const locked of rows().slice(1)) {
      expect(within(locked).queryByRole('button')).not.toBeInTheDocument();
      expect(within(locked).getByRole('img', { name: 'locked' })).toBeInTheDocument();
    }
    // With no piece in there is nothing to test, to read about, or to take home.
    expect(noButton(/Test it/)).not.toBeInTheDocument();
    expect(noButton(/Take it home/)).not.toBeInTheDocument();
    expect(noExplainer()).not.toBeInTheDocument();
  });

  // The second piece keeps the lesson's name wherever the models of the build run, wherever
  // the panel says its name: on its row, locked, being added and in; over its explainer; and
  // where the panel says that it was not added.
  test.each([
    ['a model on this machine alone', KEYED, 'Model access'],
    ['a remote model alone', KEYED_CLOUD, 'Model access'],
    ['one of each', KEYED_TWO, 'Model access'],
  ])('with %s, the second piece is named "%s"', (_models, selection, name) => {
    const named = () => row(1).querySelector('.piece-row-name')?.textContent;
    const { rerender } = render(panel(at('act2.build', {}, { selection })));
    expect(states()[1]).toBe('locked');
    expect(named()).toBe(name);
    rerender(panel(shell(1, { piece: piece('inference', 'applying') }, { selection })));
    expect(states()[1]).toBe('applying');
    expect(named()).toBe(name);
    rerender(panel(shell(2, {}, { selection }), 'inference'));
    expect(states()[1]).toBe('done');
    expect(named()).toBe(name);
    expect(button(`${name} in`)).toHaveAttribute('aria-expanded', 'true');
    expect(within(explainer(name)).getByRole('heading', { level: 3 }).textContent).toBe(name);
    rerender(panel(shell(1, { piece: piece('inference', 'failed') }, { selection })));
    expect(screen.getByRole('alert').textContent).toBe(`${name}: not added. Try again.`);
    // The row that adds it says what a press does, as ever, and so does the one after it.
    rerender(panel(shell(1, {}, { selection })));
    expect(named()).toBe('Add Model access');
    expect(sub(1)).toBe('Exercise 2 in room.py');
  });

  test('with no model the menu knows in a seat, the second piece goes by the name of its row', () => {
    const selection = { ...KEYED, seats: { efficient: 'gone', capable: null } };
    render(panel(at('act2.build', {}, { selection })));
    expect(row(1).querySelector('.piece-row-name')?.textContent).toBe('Model access');
  });

  test('the fourth piece is Keys stay outside: its row, its button and its explainer', () => {
    const named = () => row(3).querySelector('.piece-row-name')?.textContent;
    const { rerender } = render(panel(shell(2)));
    expect(states()[3]).toBe('locked');
    expect(named()).toBe('Keys stay outside');
    rerender(panel(shell(3)));
    expect(states()[3]).toBe('next');
    expect(named()).toBe('Add Keys stay outside');
    expect(sub(3)).toBe('Exercise 4 in room.py');
    expect(button('Add Keys stay outside Exercise 4 in room.py')).toBeInTheDocument();
    rerender(panel(shell(3, { piece: piece('provider', 'applying') })));
    expect(named()).toBe('Keys stay outside');
    rerender(panel(shell(3, { piece: piece('provider', 'failed') })));
    expect(screen.getByRole('alert').textContent).toBe('Keys stay outside: not added. Try again.');
    rerender(panel(shell(4), 'provider'));
    expect(button('Keys stay outside in')).toHaveAttribute('aria-expanded', 'true');
    expect(
      within(explainer('Keys stay outside')).getByRole('heading', { level: 3 }).textContent,
    ).toBe('Keys stay outside');
  });

  test('restores an applying piece from the snapshot', () => {
    // A reload, or a second tab, while the inference policy goes on: nothing here saw the click.
    const { rerender } = render(panel(shell(1, { piece: piece('inference', 'applying') })));
    expect(states()).toEqual(['done', 'applying', 'locked', 'locked', 'locked']);
    expect(row(1).querySelector('.piece-row-name')).toHaveTextContent(/^Model access$/);
    expect(sub(1)).toBe('Applying');
    expect(within(row(1)).getByRole('button')).toSatisfy(waits);
    expect(noButton(/Add Model access/)).not.toBeInTheDocument();
    // The agent is not asked anything while the sandbox changes under it.
    expect(noButton(/Test it/)).not.toBeInTheDocument();
    // It settles as the event says: in...
    rerender(panel(shell(2, { piece: piece('inference', 'in', 'Policy v2: inference_local.') })));
    expect(states()).toEqual(['done', 'done', 'next', 'locked', 'locked']);
    expect(button(`Test it: "${HELLO}"`)).toBeInTheDocument();
    // ...or failed.
    rerender(
      panel(shell(1, { piece: piece('inference', 'failed', 'the gateway did not answer') })),
    );
    expect(states()).toEqual(['done', 'failed', 'locked', 'locked', 'locked']);
    expect(screen.getByRole('alert')).toHaveTextContent(/^Model access: not added\. Try again\./);
    expect(screen.getByRole('alert').querySelector('pre')).toHaveTextContent(
      /^the gateway did not answer$/,
    );
    expect(api.addPiece).not.toHaveBeenCalled();
  });

  test('restores the sandbox being made from the snapshot, by the phase alone', () => {
    // A snapshot from before the seal said anything of its piece: the phase says it is under way.
    const { rerender } = render(panel(at('act2.sealing', { status: 'sealing', step: 'ready' })));
    expect(states()).toEqual(['applying', 'locked', 'locked', 'locked', 'locked']);
    expect(row(0).querySelector('.piece-row-name')).toHaveTextContent(/^Sandbox$/);
    expect(sub(0)).toBe('Applying: waiting for the sandbox to be ready');
    expect(noButton(/Add Sandbox/)).not.toBeInTheDocument();
    rerender(panel(shell(1, { piece: piece('sandbox', 'in') })));
    expect(states()).toEqual(['done', 'next', 'locked', 'locked', 'locked']);
    expect(api.seal).not.toHaveBeenCalled();
  });

  test('the sandbox being made says its step in plain words, and never the raw word', () => {
    const sealing = (step: string) =>
      at('act2.sealing', { status: 'sealing', step, piece: piece('sandbox', 'applying') });
    const { rerender } = render(panel(sealing('')));
    expect(sub(0)).toBe('Applying');
    for (const [step, words] of SEAL_STEPS) {
      rerender(panel(sealing(step)));
      expect(sub(0), step).toBe(`Applying: ${words}`);
    }
    // A step this page does not know, and one that is a word of JavaScript's own.
    for (const step of ['warp', 'constructor', 'toString']) {
      rerender(panel(sealing(step)));
      expect(sub(0), step).toBe('Applying');
    }
  });

  test('a piece that goes again says why, in a line cut between two words', () => {
    const again =
      'OpenShell said the sandbox was modified by another operation, so the policy update goes again in 1 s (try 2 of 5).';
    render(panel(shell(2, { piece: piece('tools', 'applying', again) })));
    expect(sub(2)).toBe('Applying: OpenShell said the sandbox was modified…');
    // The whole of it is the line's title.
    expect(row(2).querySelector('.piece-row-sub')).toHaveAttribute('title', again);
  });

  test.each([
    ['inference', 1],
    ['tools', 2],
    ['provider', 3],
    ['approvals', 4],
  ] as const)('the next row adds its piece: %s', async (name, count) => {
    render(panel(shell(count)));
    expect(states()[count]).toBe('next');
    await userEvent.click(adds(name));
    expect(api.addPiece).toHaveBeenCalledExactlyOnceWith(name);
    expect(api.seal).not.toHaveBeenCalled();
  });

  test('the next row adds its piece once, and waits for the web app to take it', async () => {
    let taken = () => {};
    vi.mocked(api.addPiece).mockReturnValue(
      new Promise((resolve) => {
        taken = () => resolve(piece('inference', 'in'));
      }),
    );
    render(panel(shell(1)));
    const add = adds('inference');
    await userEvent.click(add);
    expect(add).toSatisfy(waits);
    // It keeps the focus the press gave it, as a disabled button would not.
    expect(add).toHaveFocus();
    await userEvent.click(add);
    expect(api.addPiece).toHaveBeenCalledTimes(1);
    await act(async () => taken());
    expect(add).not.toSatisfy(waits);
  });

  test('the sandbox row asks for the seal, which the lab makes from room.py', async () => {
    render(panel(at('act2.build')));
    await userEvent.click(adds('sandbox'));
    expect(api.seal).toHaveBeenCalledExactlyOnceWith();
    expect(api.addPiece).not.toHaveBeenCalled();
  });

  // Whose code built each piece that is in (SandboxView.whose): the learner's own room.py, or
  // the reference, where room.py still has a blank for its exercise.
  test("a piece that is in says whose code built it: the learner's, or the reference", () => {
    render(panel(shell(2, { whose: { sandbox: 'yours', inference: 'reference' } })));
    expect(within(row(0)).getByText('YOUR code')).toBeInTheDocument();
    expect(within(row(1)).getByText('reference')).toBeInTheDocument();
    // A piece that is not in yet was built by nobody.
    expect(within(row(2)).queryByText(/YOUR code|reference/)).not.toBeInTheDocument();
  });

  // A piece that is in can be added again once room.py changed: the lab reads the file again
  // (POST api/act2/piece), and says what came of it.
  test.each(PIECES)('Run my code again, in the %s piece\'s explainer, posts the piece again', async (name) => {
    vi.mocked(api.addPiece).mockResolvedValue(piece(name, 'in', '', { outcome: 'already' }));
    render(panel(shell(5, { whose: { [name]: 'yours' } }), name));
    const opened = screen.getByRole('region');
    await userEvent.click(within(opened).getByRole('button', { name: 'Run my code again' }));
    expect(api.addPiece).toHaveBeenCalledExactlyOnceWith(name);
    expect(api.seal).not.toHaveBeenCalled();
  });

  // What running the code again did is said from this button's own reply (the PieceView that
  // POST api/act2/piece answers), not from the session's last piece, which another press, a
  // refusal or the read-back of the room may have set.
  test('what running the code again did: left as it was, or put in again, from its own reply', async () => {
    render(panel(shell(3, { piece: piece('tools', 'in', '', { outcome: 'already' }) }), 'tools'));
    const region = screen.getByRole('region');
    expect(region).not.toHaveTextContent('The piece was left as it was.');
    vi.mocked(api.addPiece).mockResolvedValue(piece('tools', 'in', '', { outcome: 'already' }));
    await userEvent.click(within(region).getByRole('button', { name: 'Run my code again' }));
    expect(region).toHaveTextContent('The piece was left as it was.');
    vi.mocked(api.addPiece).mockResolvedValue(piece('tools', 'in', '', { outcome: 'replaced' }));
    await userEvent.click(within(region).getByRole('button', { name: 'Run my code again' }));
    expect(region).toHaveTextContent('What room.py returns now took the place of what was in.');
    expect(region).not.toHaveTextContent('The piece was left as it was.');
  });

  // Why room.py could not be used, first, from the same reply: the lab's note, as it wrote it,
  // with a full stop (PieceView.note, lab/server/views.py); or, with no note, the lines of room.py
  // that still hold a blank (PieceView.unfilled). Then what came of it, which, when the
  // reference's code went in, is not what room.py returns.
  test('what running the code again did says first why the reference was used: the lab\'s note, or the blanks', async () => {
    render(panel(shell(3, { whose: { tools: 'reference' } }), 'tools'));
    const region = screen.getByRole('region');
    const said = () => region.querySelector('.piece-run-again-said')?.textContent;
    const press = async (fields: Partial<PieceView>) => {
      vi.mocked(api.addPiece).mockResolvedValue(piece('tools', 'in', '', fields));
      await userEvent.click(within(region).getByRole('button', { name: 'Run my code again' }));
    };
    // As it was seen in the room: the note has no full stop of its own.
    await press({ outcome: 'already', which: 'reference', note: MISTAKE });
    expect(said()).toBe(`${MISTAKE}. The piece was left as it was.`);
    // One that has its own takes no second.
    await press({ outcome: 'replaced', which: 'reference', note: NO_FUNCTION });
    expect(said()).toBe(`${NO_FUNCTION} The reference's code took the place of what was in.`);
    // With no note, the blanks still in room.py, by their lines.
    await press({ outcome: 'replaced', which: 'reference', unfilled: [57, 66, 82] });
    expect(said()).toBe(
      "room.py still has blanks on lines 57, 66, 82. The reference's code took the place of what was in.",
    );
    await press({ outcome: 'already', which: 'reference', unfilled: [57] });
    expect(said()).toBe('room.py still has blanks on line 57. The piece was left as it was.');
    // The note says why, whatever blanks there are.
    await press({ outcome: 'already', which: 'reference', note: MISTAKE, unfilled: [57] });
    expect(said()).toBe(`${MISTAKE}. The piece was left as it was.`);
    // The reference's code put in again, with nothing said of why.
    await press({ outcome: 'replaced', which: 'reference' });
    expect(said()).toBe("The reference's code took the place of what was in.");
    // The learner's own code: what room.py returns now.
    await press({ outcome: 'replaced', which: 'yours' });
    expect(said()).toBe('What room.py returns now took the place of what was in.');
  });

  // A piece that is in and that the reference built says why, in one line over the real thing
  // behind it, from the session's piece when that is this piece (its note, or its blanks). Once
  // another piece was asked for, the session holds no reason for this one: the line says where
  // the reason is.
  test('the explainer of a piece the reference built says why, in one line over the real thing behind it', () => {
    const whose = { sandbox: 'yours', inference: 'yours', tools: 'reference' } as const;
    const builtLine = (view: SessionView) => {
      const { unmount } = render(panel(view, 'tools'));
      const built = screen.getByRole('region').querySelector('.piece-explainer-built');
      if (built !== null) expect(built.nextElementSibling).toHaveClass('piece-explainer-real');
      const words = built?.textContent ?? null;
      unmount();
      return words;
    };
    const last = (fields: Partial<PieceView>) =>
      shell(3, { whose, piece: piece('tools', 'in', '', { which: 'reference', outcome: 'added', ...fields }) });
    expect(builtLine(last({ note: MISTAKE }))).toBe(`The reference built this piece: ${MISTAKE}.`);
    expect(builtLine(last({ note: NO_FUNCTION }))).toBe(
      `The reference built this piece: ${NO_FUNCTION}`,
    );
    expect(builtLine(last({ unfilled: [57, 66, 82] }))).toBe(
      'The reference built this piece: room.py still has blanks on lines 57, 66, 82.',
    );
    const WHERE = 'The reference built this piece. "The real thing behind it" says why.';
    // Another piece asked for since.
    const since = shell(4, {
      whose: { ...whose, provider: 'yours' },
      piece: piece('provider', 'in', '', { which: 'yours', outcome: 'added' }),
    });
    expect(builtLine(since)).toBe(WHERE);
    // This piece, with no reason said: none to give.
    expect(builtLine(last({}))).toBe(WHERE);
    // Not a piece the learner's code built, nor one that is not in.
    expect(builtLine(shell(3, { whose: { ...whose, tools: 'yours' } }))).toBeNull();
    expect(builtLine(shell(2, { whose }))).toBeNull();
  });

  // The lab refuses to change a running sandbox's file and process rules (lab/pieces.py, CHANGED,
  // which ends in FIXED): a 409, while the session's piece says the sandbox was left as it was.
  // Only the notice speaks.
  test('a refusal to run the code again shows only its notice, and no line of what it did', async () => {
    const fixed =
      "room.py's sandbox_policy() or sandbox_commands() now returns something other than what " +
      "the running sandbox was built from. A sandbox's file and process rules are fixed when it " +
      'starts, so they cannot be changed in place: empty the room with `python -m lab reset`, ' +
      'then add "Sandbox" again.';
    const pushNotice = vi.fn();
    vi.mocked(api.addPiece).mockRejectedValue(new ApiError(409, fixed, 'POST /act2/piece'));
    const view = shell(5, {
      whose: { sandbox: 'yours' },
      piece: piece('sandbox', 'in', '', { outcome: 'already' }),
    });
    render(<PushNoticeContext value={pushNotice}>{panel(view, 'sandbox')}</PushNoticeContext>);
    const region = screen.getByRole('region');
    await userEvent.click(within(region).getByRole('button', { name: 'Run my code again' }));
    expect(api.addPiece).toHaveBeenCalledExactlyOnceWith('sandbox');
    expect(pushNotice).toHaveBeenCalledTimes(1);
    expect(region.querySelector('.piece-run-again-said')).toBeNull();
    expect(region).not.toHaveTextContent('The piece was left as it was.');
  });

  test('Run my code again waits while a piece goes in, and while the agent answers', () => {
    const { rerender } = render(
      panel(shell(3, { piece: piece('provider', 'applying', 'Running the code in room.py') }), 'tools'),
    );
    expect(waits(button('Run my code again'))).toBe(true);
    rerender(
      panel(
        shell(3, {}, {
          transcripts: {
            twin: [],
            shell: [{ ...shellMessage('m1', 'user', 'hello', HELLO), status: 'streaming' }],
          },
        }),
        'tools',
      ),
    );
    expect(waits(button('Run my code again'))).toBe(true);
    rerender(panel(shell(3), 'tools'));
    expect(waits(button('Run my code again'))).toBe(false);
  });

  // A piece that was in, and failed as it was added again, is still in: the lab keeps what was
  // there. Why it failed is said all the same, in full: the lab's words for a function of
  // room.py that stopped, and after a blank line its line for a piece that was in
  // (lab/pieces.py, add and _then).
  test('a piece that fails as its code runs again says why in full, and that the piece in is unchanged', () => {
    const why = "tools_policy() stopped with KeyError: 'endpoints'\n\nTool rules: still in, as it was.";
    render(panel(shell(3, { piece: piece('tools', 'failed', why) })));
    expect(states()).toEqual(['done', 'done', 'done', 'next', 'locked']);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent(
      /^Running the code for Tool rules again failed\. What was in is still in\./,
    );
    expect(alert.querySelector('pre')?.textContent).toBe(why);
  });

  // Nothing is abstracted away: why a piece failed is the lab's own words, all of them, as
  // OpenShell or the learner's room.py gave them (PieceView.error), and the panel shows them. A
  // command that failed for a piece that was not in is its error as OpenShell printed it, and
  // nothing more (lab/pieces.py): OpenShell 0.1.12 draws its errors in a box down the left.
  test('a failed piece says so, shows why in full, in its own words, and offers try again', async () => {
    const why =
      "Error:   × code: 'Client specified an invalid argument', message: \"policy is not valid:\n" +
      "  │ unknown field 'endpoint'. See the policy schema.\"";
    // The piece's detail is the error's first sentence (lab/server/engine.py, _first_sentence).
    const first = why.split('\n')[0];
    render(panel(shell(2, { piece: piece('tools', 'failed', first, { error: why }) })));
    expect(states()).toEqual(['done', 'done', 'failed', 'locked', 'locked']);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent(/^Tool rules: not added\. Try again\./);
    // Every word of it, its lines as they came, in a box that scrolls: the keyboard reaches it
    // too, and it is named for what it holds.
    const words = alert.querySelector('pre')!;
    expect(words.textContent).toBe(why);
    expect(words).toHaveAttribute('tabindex', '0');
    expect(words).toHaveAttribute('aria-label', 'Why Tool rules failed');
    // Said once, where a screen reader hears it: the row itself is short.
    expect(screen.getAllByText(/: not added\./)).toHaveLength(1);
    expect(sub(2)).toBe('Not added');
    const again = button('Try again Not added');
    await userEvent.click(again);
    expect(api.addPiece).toHaveBeenCalledExactlyOnceWith('tools');
    // The pieces after it stay locked, and the piece before it can still be tested.
    expect(noButton(/Add Keys stay outside/)).not.toBeInTheDocument();
    expect(button(`Test it: "${HELLO}"`)).toBeInTheDocument();
  });

  test('a failed piece with no reason says the same', () => {
    render(panel(shell(1, { piece: piece('inference', 'failed') })));
    expect(screen.getByRole('alert')).toHaveTextContent(/^Model access: not added\. Try again\.$/);
  });

  // A seal that fails ends back at the build with the sandbox piece failed, whatever became of
  // the sandbox on the way: a failed upload tears a ready sandbox down.
  test.each(['failed', 'deleting', 'none'] as const)(
    'a failed sandbox offers try again: the sandbox %s',
    async (status) => {
      const why = "sandbox_policy() stopped with NameError: name 'polcy' is not defined";
      render(panel(at('act2.build', { status, piece: piece('sandbox', 'failed', why) })));
      expect(states()).toEqual(['failed', 'locked', 'locked', 'locked', 'locked']);
      expect(screen.getByRole('alert')).toHaveTextContent(/^Sandbox: not added\. Try again\./);
      expect(screen.getByRole('alert').querySelector('pre')?.textContent).toBe(why);
      expect(screen.getAllByText(/: not added\./)).toHaveLength(1);
      await userEvent.click(button('Try again Not added'));
      // The seal takes no body (lab/server/app.py): the sandbox is made from room.py.
      expect(api.seal).toHaveBeenCalledExactlyOnceWith();
    },
  );

  // While the seal is under way and the sandbox's piece is a failure, the step named is the one
  // that failed, as its sandbox is torn down, or a stale one, as a new try begins.
  test.each([
    ['as a new try begins', 'none', ''],
    ['as a new try begins, the last step still named', 'none', 'ready'],
    ['as the failed sandbox is torn down', 'failed', 'agent'],
    ['as the failed sandbox is torn down', 'deleting', 'agent'],
  ] as const)(
    'a seal under way over a failed sandbox piece says plain Applying: %s (%s)',
    (_when, status, step) => {
      const before = piece('sandbox', 'failed', 'The sandbox did not answer in time.');
      render(panel(at('act2.sealing', { status, step, piece: before })));
      expect(states()).toEqual(['applying', 'locked', 'locked', 'locked', 'locked']);
      expect(sub(0)).toBe('Applying');
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(noButton(/Try again/)).not.toBeInTheDocument();
    },
  );

  test('with the sandbox just in and the session not yet running, the next piece waits', async () => {
    // The seal is done, and for a second the session is still sealing: the web app takes no
    // piece until it runs.
    const dwell = at('act2.sealing', {
      name: 'sb-e35a31a1',
      status: 'ready',
      pieces: ['sandbox'],
      piece: piece('sandbox', 'in'),
    });
    const { rerender } = render(panel(dwell));
    expect(states()).toEqual(['done', 'waiting', 'locked', 'locked', 'locked']);
    const add = adds('inference');
    expect(add).toSatisfy(waits);
    await userEvent.click(add);
    expect(api.addPiece).not.toHaveBeenCalled();
    expect(api.seal).not.toHaveBeenCalled();
    expect(noButton(/Test it/)).not.toBeInTheDocument();
    // The session runs: the same button, the focus still on it, now takes the press.
    rerender(panel(shell(1, { piece: piece('sandbox', 'in') })));
    expect(states()).toEqual(['done', 'next', 'locked', 'locked', 'locked']);
    expect(adds('inference')).toBe(add);
    expect(add).toHaveFocus();
    await userEvent.click(add);
    expect(api.addPiece).toHaveBeenCalledExactlyOnceWith('inference');
  });

  test('at the build the sandbox is to be added, whatever pieces a sandbox before it left listed', async () => {
    // The presenter skipped back to the build from a sealed session: its pieces are still
    // listed, and a seal makes the sandbox anew.
    const back = (sandbox: Partial<SandboxView> = {}) =>
      at('act2.build', {
        name: 'sb-e35a31a1',
        status: 'ready',
        pieces: PIECES.slice(0, 3),
        piece: piece('tools', 'in'),
        ...sandbox,
      });
    const onSelect = vi.fn();
    const { rerender } = render(panel(back(), null, onSelect));
    expect(states()).toEqual(['next', 'locked', 'locked', 'locked', 'locked']);
    expect(noButton(/Test it/)).not.toBeInTheDocument();
    await userEvent.click(adds('sandbox'));
    expect(api.seal).toHaveBeenCalledExactlyOnceWith();
    expect(api.addPiece).not.toHaveBeenCalled();
    // While the sandbox before it is torn down, the list is still the old one's: the seal is
    // under way, and no piece of the old sandbox is said to have gone in.
    rerender(panel({ ...back(), phase: 'act2.sealing' }, null, onSelect));
    expect(states()).toEqual(['applying', 'locked', 'locked', 'locked', 'locked']);
    expect(onSelect).not.toHaveBeenCalled();
    // A seal that failed there offers to try again, as from any build.
    rerender(panel(back({ piece: piece('sandbox', 'failed', 'no answer') }), null, onSelect));
    expect(states()).toEqual(['failed', 'locked', 'locked', 'locked', 'locked']);
    // And with every piece of the old sandbox listed, there is nothing to take home.
    rerender(panel(back({ pieces: [...PIECES], piece: piece('approvals', 'in') }), null, onSelect));
    expect(states()).toEqual(['next', 'locked', 'locked', 'locked', 'locked']);
    expect(noButton(/Take it home/)).not.toBeInTheDocument();
  });

  test('a seal refused because one is under way makes no notice: the row follows the view', async () => {
    const pushNotice = vi.fn();
    const page = (view: SessionView) => (
      <PushNoticeContext value={pushNotice}>{panel(view)}</PushNoticeContext>
    );
    // As when another press, or another tab, asked for it a moment before.
    vi.mocked(api.seal).mockRejectedValue(
      new ApiError(409, 'This needs act2.build, and the session is in act2.sealing'),
    );
    const { rerender } = render(page(at('act2.build')));
    await userEvent.click(adds('sandbox'));
    expect(api.seal).toHaveBeenCalledTimes(1);
    expect(pushNotice).not.toHaveBeenCalled();
    rerender(page(at('act2.sealing', { status: 'sealing', step: 'create' })));
    expect(states()[0]).toBe('applying');
    expect(sub(0)).toBe('Applying: creating the sandbox');
    // Any other failure of the call is the call's to tell.
    rerender(page(at('act2.build')));
    vi.mocked(api.seal).mockRejectedValue(new ApiError(502, 'The gateway did not answer'));
    await userEvent.click(adds('sandbox'));
    expect(pushNotice).toHaveBeenCalledExactlyOnceWith('The gateway did not answer', 'error');
  });

  test('the sandbox row asks for one seal, however often it is pressed', async () => {
    let taken = () => {};
    vi.mocked(api.seal).mockReturnValue(
      new Promise((resolve) => {
        taken = () => resolve(piece('sandbox', 'in'));
      }),
    );
    render(panel(at('act2.build')));
    const add = adds('sandbox');
    await userEvent.click(add);
    expect(add).toSatisfy(waits);
    expect(add).toHaveFocus();
    await userEvent.click(add);
    await userEvent.click(add);
    expect(api.seal).toHaveBeenCalledTimes(1);
    await act(async () => taken());
  });

  test("a piece that failed is the session's to tell: its refusal makes no notice of the call's", async () => {
    const pushNotice = vi.fn();
    vi.mocked(api.addPiece).mockRejectedValue(
      new ApiError(502, 'The "Model access" piece failed: the gateway did not answer'),
    );
    render(<PushNoticeContext value={pushNotice}>{panel(shell(1))}</PushNoticeContext>);
    await userEvent.click(adds('inference'));
    expect(api.addPiece).toHaveBeenCalledTimes(1);
    expect(pushNotice).not.toHaveBeenCalled();
    // What the session does not show, the call tells: here, the lab busy with the same piece,
    // asked for from another tab.
    const refusal = 'The "Model access" piece is being added: wait for it to finish.';
    vi.mocked(api.addPiece).mockRejectedValue(new ApiError(409, refusal));
    await userEvent.click(adds('inference'));
    expect(pushNotice).toHaveBeenCalledExactlyOnceWith(refusal, 'error');
  });

  test('the next piece, the test and the take-home wait while the agent answers', async () => {
    const asking = { ...shellMessage('m1', 'user', 'hello', HELLO), status: 'streaming' as const };
    const answering = { transcripts: { twin: [], shell: [asking] } };
    const { rerender } = render(panel(shell(1, {}, answering)));
    expect(adds('inference')).toSatisfy(waits);
    expect(button(`Test it: "${HELLO}"`)).toSatisfy(waits);
    await userEvent.click(adds('inference'));
    await userEvent.click(button(`Test it: "${HELLO}"`));
    rerender(panel(shell(5, {}, answering)));
    expect(button('Take it home →')).toSatisfy(waits);
    await userEvent.click(button('Take it home →'));
    expect(api.addPiece).not.toHaveBeenCalled();
    expect(api.chat).not.toHaveBeenCalled();
    expect(api.exportRepo).not.toHaveBeenCalled();
    // Once it has answered, they are there to press.
    const answered = { transcripts: { twin: [], shell: [{ ...asking, status: 'done' as const }] } };
    rerender(panel(shell(1, {}, answered)));
    expect(adds('inference')).not.toSatisfy(waits);
    expect(button(`Test it: "${HELLO}"`)).not.toSatisfy(waits);
  });

  test.each([
    [1, 'hello', HELLO],
    [2, 'hello', HELLO],
    [3, 'weather', WEATHER],
    [4, 'govinfo', GOVINFO],
    [5, 'new_host', NEW_HOST],
  ] as const)(
    'with %i in, the test row plays the first ask that tests it: %s',
    async (count, id, prompt) => {
      render(panel(shell(count)));
      await userEvent.click(button(`Test it: "${prompt}"`));
      expect(api.chat).toHaveBeenCalledExactlyOnceWith({ target: 'shell', card: id });
    },
  );

  // The session as the stream shows it once the sandboxed agent was asked `asks`, in order, each
  // answered: the page sees each ask at the stage of the room it was made at.
  function asked(view: SessionView, ...asks: CardId[]): SessionView {
    const sent = asks.map((id, i) => ({
      ...shellMessage(`${view.sandbox.pieces.length}-${id}-${i}`, 'user', id, id),
      status: 'done' as const,
    }));
    return {
      ...view,
      transcripts: { twin: [], shell: [...(view.transcripts.shell ?? []), ...sent] },
    };
  }

  test('Test it steps through the asks of its piece, and stays on the last of them', async () => {
    // An agent with Weather and GovInfo.
    const tools = shell(3);
    const { rerender } = render(panel(tools));
    // The weather, which works.
    await userEvent.click(button(`Test it: "${WEATHER}"`));
    expect(api.chat).toHaveBeenLastCalledWith({ target: 'shell', card: 'weather' });
    // Once the session shows it was asked, GovInfo, which stops at the door for want of its
    // key: what the next piece is for.
    rerender(panel(asked(tools, 'weather')));
    expect(noButton(`Test it: "${WEATHER}"`)).not.toBeInTheDocument();
    await userEvent.click(button(`Test it: "${GOVINFO}"`));
    expect(api.chat).toHaveBeenLastCalledWith({ target: 'shell', card: 'govinfo' });
    // Each was tried: the row stays on the last, to play again, and the next row is the one to
    // press.
    const tested = asked(tools, 'weather', 'govinfo');
    rerender(panel(tested));
    await userEvent.click(button(`Test it: "${GOVINFO}"`));
    expect(api.chat).toHaveBeenCalledTimes(3);
    expect(adds('provider')).not.toSatisfy(waits);
    // The provider goes in: GovInfo's ask again, which works now, then the keys.
    const provider = { ...tested, sandbox: { ...tested.sandbox, pieces: PIECES.slice(0, 4) } };
    rerender(panel(provider));
    expect(button(`Test it: "${GOVINFO}"`)).toBeInTheDocument();
    rerender(panel(asked(provider, 'govinfo')));
    expect(button(`Test it: "${KEYS}"`)).toBeInTheDocument();
    rerender(panel(asked(provider, 'govinfo', 'keys')));
    expect(button(`Test it: "${KEYS}"`)).toBeInTheDocument();
    // GovInfo's second ask is never Test it's: it is a chip of the chat, and no more.
    expect(noButton(`Test it: "${LAW}"`)).not.toBeInTheDocument();
  });

  test('with Calendar and Web Search added, Test it plays the weather, the cancel, then GovInfo; then GovInfo and the keys: never Web Search', async () => {
    const cards = [
      ...CARDS,
      card('search', 'Search', SEARCH, { needs_tool: 'web_search', twin_ok: false }),
      card('calendar', 'Calendar', CALENDAR, { needs_tool: 'calendar' }),
    ];
    const tools = shell(3, {}, { cards });
    const { rerender } = render(panel(tools));
    await userEvent.click(button(`Test it: "${WEATHER}"`));
    // The calendar's cancel, which its rule refuses.
    rerender(panel(asked(tools, 'weather')));
    await userEvent.click(button(`Test it: "${CALENDAR}"`));
    expect(api.chat).toHaveBeenLastCalledWith({ target: 'shell', card: 'calendar' });
    // Then the one keyed ask, GovInfo's.
    rerender(panel(asked(tools, 'weather', 'calendar')));
    await userEvent.click(button(`Test it: "${GOVINFO}"`));
    expect(api.chat).toHaveBeenLastCalledWith({ target: 'shell', card: 'govinfo' });
    const tested = asked(tools, 'weather', 'calendar', 'govinfo');
    rerender(panel(tested));
    expect(button(`Test it: "${GOVINFO}"`)).toBeInTheDocument();
    expect(noButton(`Test it: "${SEARCH}"`)).not.toBeInTheDocument();
    const provider = { ...tested, sandbox: { ...tested.sandbox, pieces: PIECES.slice(0, 4) } };
    rerender(panel(provider));
    expect(button(`Test it: "${GOVINFO}"`)).toBeInTheDocument();
    rerender(panel(asked(provider, 'govinfo')));
    expect(button(`Test it: "${KEYS}"`)).toBeInTheDocument();
    expect(api.chat).not.toHaveBeenCalledWith({ target: 'shell', card: 'search' });
  });

  test('with GovInfo taken out and Web Search added, Test it plays Web Search, as before', async () => {
    const cards = [
      ...CARDS.filter((each) => each.needs_tool !== 'govinfo'),
      card('search', 'Search', SEARCH, { needs_tool: 'web_search', twin_ok: false }),
    ];
    const tools = shell(3, {}, { cards, selection: { ...KEYED, tools: ['weather', 'web_search'] } });
    const { rerender } = render(panel(asked(tools, 'weather')));
    await userEvent.click(button(`Test it: "${SEARCH}"`));
    expect(api.chat).toHaveBeenLastCalledWith({ target: 'shell', card: 'search' });
    const provider = { ...tools, sandbox: { ...tools.sandbox, pieces: PIECES.slice(0, 4) } };
    rerender(panel(provider));
    expect(button(`Test it: "${SEARCH}"`)).toBeInTheDocument();
  });

  describe("which is lit: Test it, while its piece's test is still to try; then the next step", () => {
    const lit = (element: HTMLElement) => element.hasAttribute('data-lit');
    const quiet = (element: HTMLElement) => element.hasAttribute('data-quiet');

    test.each<[string, PieceName | null]>([
      ['in the explainer of the piece it tests', 'tools'],
      ['under the rows, the explainer closed', null],
      ['under the rows, the explainer on an earlier piece', 'sandbox'],
    ])('the test still to try, Test it is the lit one, %s, and the next row the quiet one, which still takes a press at once', async (_, selected) => {
      render(panel(shell(3), selected));
      expect(button(`Test it: "${WEATHER}"`)).toSatisfy(lit);
      const next = adds('provider');
      expect(next).toSatisfy(quiet);
      // Its words and its arrow as they are: the button that adds the piece.
      expect(next).toHaveAttribute('data-state', 'next');
      expect(next).not.toSatisfy(waits);
      await userEvent.click(next);
      expect(api.addPiece).toHaveBeenCalledExactlyOnceWith('provider');
    });

    test('one of its asks tried and another still to try: Test it stays the lit one, on the next ask', () => {
      render(panel(asked(shell(3), 'weather')));
      expect(button(`Test it: "${GOVINFO}"`)).toSatisfy(lit);
      expect(adds('provider')).toSatisfy(quiet);
    });

    test('each ask of the piece tried: the next row is the lit one, and Test it goes back to its outline', () => {
      const { rerender } = render(panel(shell(3)));
      expect(button(`Test it: "${WEATHER}"`)).toSatisfy(lit);
      rerender(panel(asked(shell(3), 'weather', 'govinfo')));
      expect(button(`Test it: "${GOVINFO}"`)).not.toSatisfy(lit);
      expect(adds('provider')).not.toSatisfy(quiet);
      // The next piece goes in: its own test is to try, and the row after it is the quiet one.
      const provider = asked(shell(3), 'weather', 'govinfo');
      rerender(panel({ ...provider, sandbox: { ...provider.sandbox, pieces: PIECES.slice(0, 4) } }));
      expect(button(`Test it: "${GOVINFO}"`)).toSatisfy(lit);
      expect(adds('approvals')).toSatisfy(quiet);
    });

    test('a piece with no test to offer: no Test it, and the next row is the lit one', () => {
      // Before the session offers any card.
      render(panel(shell(2, {}, { cards: [] })));
      expect(noButton(/Test it/)).not.toBeInTheDocument();
      expect(adds('tools')).not.toSatisfy(quiet);
      expect(adds('tools')).toHaveAttribute('data-state', 'next');
    });

    test('no row but the next one is ever the quiet one: not one that is in, locked, being added or failed', () => {
      const { rerender } = render(panel(shell(2, { piece: piece('tools', 'failed') })));
      expect(document.querySelectorAll('[data-quiet]')).toHaveLength(0);
      rerender(panel(shell(2)));
      expect([...document.querySelectorAll('[data-quiet]')]).toEqual([adds('tools')]);
    });

    test('with every piece in, Take it home is the quiet one until the last piece is tested, and takes a press all the while', async () => {
      const { rerender } = render(panel(shell(5)));
      expect(button(`Test it: "${NEW_HOST}"`)).toSatisfy(lit);
      expect(button('Take it home →')).toSatisfy(quiet);
      expect(button('Take it home →')).not.toSatisfy(waits);
      rerender(panel(asked(shell(5), 'new_host')));
      expect(button(`Test it: "${NEW_HOST}"`)).not.toSatisfy(lit);
      expect(button('Take it home →')).not.toSatisfy(quiet);
      rerender(panel(shell(5)));
      await userEvent.click(button('Take it home →'));
      expect(api.exportRepo).toHaveBeenCalledExactlyOnceWith();
    });

    test('while it waits, the lit Test it says that it waits, as before: still the lit one once the agent has answered another ask', () => {
      const asking = { ...shellMessage('m1', 'user', 'hello', HELLO), status: 'streaming' as const };
      const { rerender } = render(panel(shell(3, {}, { transcripts: { twin: [], shell: [asking] } })));
      const test = button(`Test it: "${WEATHER}"`);
      expect(test).toSatisfy(waits);
      expect(test).toSatisfy(lit);
      const answered = { ...asking, status: 'done' as const };
      rerender(panel(shell(3, {}, { transcripts: { twin: [], shell: [answered] } })));
      expect(button(`Test it: "${WEATHER}"`)).not.toSatisfy(waits);
      expect(button(`Test it: "${WEATHER}"`)).toSatisfy(lit);
    });

    test("it is lit exactly while the stage's hint says to test it: the two read one rule", () => {
      const views: [string, SessionView][] = [
        ['one piece in', shell(1)],
        ['one piece in, tested', asked(shell(1), 'hello')],
        ['three in', shell(3)],
        ['three in, one ask of two tried', asked(shell(3), 'weather')],
        ['three in, tested', asked(shell(3), 'weather', 'govinfo')],
        ['three in, another ask made', asked(shell(3), 'todo')],
        ['every piece in', shell(5)],
        ['every piece in, tested', asked(shell(5), 'new_host')],
      ];
      for (const [name, view] of views) {
        forgetAsked();
        const { unmount } = render(panel(view));
        const says = stageCopy(view).hint === 'Test it in the chat.';
        expect(lit(button(/^Test it: /)), name).toBe(says);
        unmount();
      }
    });
  });

  test('after the inference policy, Test it says hi again, then asks for the to-do list', () => {
    const inference = shell(2);
    const { rerender } = render(panel(inference));
    expect(button(`Test it: "${HELLO}"`)).toBeInTheDocument();
    rerender(panel(asked(inference, 'hello')));
    expect(button(`Test it: "${TODO}"`)).toBeInTheDocument();
    rerender(panel(asked(inference, 'hello', 'todo')));
    expect(button(`Test it: "${TODO}"`)).toBeInTheDocument();
  });

  test('a build with no tool that takes a key tests the provider by asking for its keys alone', () => {
    const cards = CARDS.filter((each) => each.needs_tool !== 'govinfo');
    render(panel(shell(4, {}, { selection: KEYLESS, cards })));
    expect(button(`Test it: "${KEYS}"`)).toBeInTheDocument();
  });

  test('the test row says the whole of a long ask, to whoever hovers it or hears it', () => {
    render(panel(shell(5)));
    // Its name is the whole ask, though it shows three lines of it (PiecesPanel.css).
    const ask = button(`Test it: "${NEW_HOST}"`);
    expect(ask).toHaveAttribute('title', `Test it: "${NEW_HOST}"`);
    expect(ask.querySelector('.pieces-test-words')).toHaveTextContent(`Test it: "${NEW_HOST}"`);
  });

  test('the test row sends its ask once, and waits until the session shows its turn', async () => {
    let taken = () => {};
    vi.mocked(api.chat).mockReturnValue(
      new Promise((resolve) => {
        taken = () => resolve({ message_id: 'm1', thread_id: 'thread-2' });
      }),
    );
    const view = shell(1);
    const { rerender } = render(panel(view));
    const ask = button(`Test it: "${HELLO}"`);
    await userEvent.click(ask);
    expect(ask).toSatisfy(waits);
    expect(ask).toHaveFocus();
    await userEvent.click(ask);
    expect(api.chat).toHaveBeenCalledTimes(1);
    // The web app took it; the stream has not shown it yet: a second ask would cancel it.
    await act(async () => taken());
    expect(ask).toSatisfy(waits);
    await userEvent.click(ask);
    expect(api.chat).toHaveBeenCalledTimes(1);
    // Its turn shows, answered: the row takes a press again.
    rerender(panel(asked(view, 'hello')));
    expect(ask).not.toSatisfy(waits);
    expect(ask).toHaveFocus();
  });

  test('a test the web app refused frees the row at once', async () => {
    const pushNotice = vi.fn();
    vi.mocked(api.chat).mockRejectedValue(new ApiError(409, 'The agent is answering'));
    render(
      <PushNoticeContext.Provider value={pushNotice}>{panel(shell(1))}</PushNoticeContext.Provider>,
    );
    await userEvent.click(button(`Test it: "${HELLO}"`));
    expect(pushNotice).toHaveBeenCalledExactlyOnceWith('The agent is answering', 'error');
    expect(button(`Test it: "${HELLO}"`)).not.toSatisfy(waits);
  });

  test('the test row waits while the sandbox loads a decision made at the door', async () => {
    render(panel(shell(5, { step: 'reloading' })));
    expect(button(`Test it: "${NEW_HOST}"`)).toSatisfy(waits);
    await userEvent.click(button(`Test it: "${NEW_HOST}"`));
    expect(api.chat).not.toHaveBeenCalled();
  });

  test('an ask the session does not offer is not offered as a test', () => {
    // No card for GovInfo among the session's: the tools' policies are tested with the
    // weather alone.
    const without = CARDS.filter((each) => each.needs_tool !== 'govinfo');
    const { rerender } = render(panel(asked(shell(3, {}, { cards: without }), 'weather')));
    expect(button(`Test it: "${WEATHER}"`)).toBeInTheDocument();
    expect(noButton(`Test it: "${GOVINFO}"`)).not.toBeInTheDocument();
    // And none at all before the session offers any card.
    rerender(panel(shell(2, {}, { cards: [] })));
    expect(noButton(/Test it/)).not.toBeInTheDocument();
  });

  describe('where Test it stands', () => {
    // Whether `a` comes before `b` on the page.
    const before = (a: Element, b: Element) =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    const tests = () => screen.getAllByRole('button', { name: /^Test it: / });

    test('in the explainer of the piece it tests, while that explainer is on show: after what to watch for and the fold, before Run my code again', () => {
      // Three pieces in: Test it tests the tools' policies, the latest.
      render(panel(shell(3), 'tools'));
      const region = explainer('Tool rules');
      const ask = button(`Test it: "${WEATHER}"`);
      expect(region).toContainElement(ask);
      expect(before(region.querySelector('.piece-explainer-watch')!, ask)).toBe(true);
      // The fold is the last of the text, and Test it is in the foot under it.
      expect(before(region.querySelector('details')!, ask)).toBe(true);
      expect(within(region).getAllByRole('button').map((each) => each.textContent)).toEqual([
        '×',
        'Expand',
        `Test it: "${WEATHER}"`,
        'Run my code again',
      ]);
      // The same row as under the rows: its words, its whole ask to whoever hovers it.
      expect(ask).toHaveClass('pieces-test');
      expect(ask).toHaveAttribute('title', `Test it: "${WEATHER}"`);
      expect(ask).not.toSatisfy(waits);
      // Drawn once: not under the rows too.
      expect(tests()).toEqual([ask]);
    });

    test.each<[string, PieceName | null]>([
      ['closed', null],
      ['open on an earlier piece', 'sandbox'],
    ])('under the rows, where it was, with the explainer %s', (_, selected) => {
      render(panel(shell(3), selected));
      const ask = button(`Test it: "${WEATHER}"`);
      expect(screen.queryByRole('region')?.contains(ask) ?? false).toBe(false);
      expect(before(row(4), ask)).toBe(true);
      if (selected !== null) expect(before(ask, explainer('Sandbox'))).toBe(true);
      expect(tests()).toEqual([ask]);
    });

    test('an explainer whose piece is not in yet, picked in the room, holds no test', () => {
      render(panel(shell(2), 'tools'));
      const ask = button(`Test it: "${HELLO}"`);
      expect(explainer('Tool rules')).not.toContainElement(ask);
      expect(tests()).toEqual([ask]);
    });

    test.each<[string, PieceName | null]>([
      ['in the explainer of the piece it tests', 'tools'],
      ['under the rows, the explainer closed', null],
      ['under the rows, the explainer on an earlier piece', 'inference'],
    ])('one ask is sent per press, %s', async (_, selected) => {
      let taken = () => {};
      vi.mocked(api.chat).mockReturnValue(
        new Promise((resolve) => {
          taken = () => resolve({ message_id: 'm1', thread_id: 'thread-2' });
        }),
      );
      render(panel(shell(3), selected));
      const ask = button(`Test it: "${WEATHER}"`);
      await userEvent.click(ask);
      expect(api.chat).toHaveBeenCalledExactlyOnceWith({ target: 'shell', card: 'weather' });
      // On its way: it waits, keeps the focus, and takes no second press.
      expect(ask).toSatisfy(waits);
      expect(ask).toHaveFocus();
      await userEvent.click(ask);
      await act(async () => taken());
      await userEvent.click(ask);
      expect(api.chat).toHaveBeenCalledTimes(1);
    });

    test('in the explainer it waits as it does under the rows: while the agent answers, and while the sandbox loads a decision', async () => {
      const asking = { ...shellMessage('m1', 'user', 'hello', HELLO), status: 'streaming' as const };
      const answering = { transcripts: { twin: [], shell: [asking] } };
      const { rerender } = render(panel(shell(1, {}, answering), 'sandbox'));
      const hello = button(`Test it: "${HELLO}"`);
      expect(explainer('Sandbox')).toContainElement(hello);
      expect(hello).toSatisfy(waits);
      await userEvent.click(hello);
      rerender(panel(shell(5, { step: 'reloading' }), 'approvals'));
      const host = button(`Test it: "${NEW_HOST}"`);
      expect(explainer('You at the door')).toContainElement(host);
      expect(host).toSatisfy(waits);
      await userEvent.click(host);
      expect(api.chat).not.toHaveBeenCalled();
    });

    test('it follows the explainer: in it as its piece goes in, back under the rows as it closes, steps on where it stands', async () => {
      const { rerender } = render(<Held view={shell(1)} />);
      expect(noExplainer()).not.toBeInTheDocument();
      expect(before(row(4), button(`Test it: "${HELLO}"`))).toBe(true);
      // The inference policy goes in: its explainer opens, with its test in it.
      const two = shell(2, { piece: piece('inference', 'in') });
      rerender(<Held view={two} />);
      expect(explainer(LOCAL)).toContainElement(button(`Test it: "${HELLO}"`));
      // Tried, it steps on to the piece's next ask, there.
      const asked = {
        ...shellMessage('2-hello', 'user', 'hello', HELLO),
        status: 'done' as const,
      };
      rerender(<Held view={{ ...two, transcripts: { twin: [], shell: [asked] } }} />);
      expect(explainer(LOCAL)).toContainElement(button(`Test it: "${TODO}"`));
      // Closed: under the rows again.
      await userEvent.click(
        within(explainer(LOCAL)).getByRole('button', { name: 'Close' }),
      );
      expect(noExplainer()).not.toBeInTheDocument();
      expect(before(row(4), button(`Test it: "${TODO}"`))).toBe(true);
      expect(tests()).toHaveLength(1);
    });

    test("the keyboard's order in the explainer is the order it reads in: ×, the fold and its Expand at the text's end, then Test it", async () => {
      render(<Held view={shell(3)} first="tools" />);
      const region = explainer('Tool rules');
      const close = within(region).getByRole('button', { name: 'Close' });
      const ask = button(`Test it: "${WEATHER}"`);
      const fold = within(region).getByText('The real thing behind it');
      const large = within(region).getByRole('button', { name: 'Expand the real thing behind it' });
      // In the page's own order, which nothing reorders.
      expect(before(close, fold)).toBe(true);
      expect(before(fold, large)).toBe(true);
      expect(before(large, ask)).toBe(true);
      expect(region.querySelectorAll('[tabindex]')).toHaveLength(0);
      close.focus();
      await userEvent.tab();
      expect(fold).toHaveFocus();
      await userEvent.tab();
      expect(large).toHaveFocus();
      await userEvent.tab();
      expect(ask).toHaveFocus();
      // A test that waits keeps its place in that order.
      await userEvent.click(ask);
      expect(ask).toSatisfy(waits);
      large.focus();
      await userEvent.tab();
      expect(ask).toHaveFocus();
    });

    test('Escape and × close the explainer from its test, and the focus goes back to the row', async () => {
      render(<Held view={shell(3)} first="tools" />);
      button(`Test it: "${WEATHER}"`).focus();
      await userEvent.keyboard('{Escape}');
      expect(noExplainer()).not.toBeInTheDocument();
      expect(button('Tool rules in')).toHaveFocus();
      // Open again, by its row; closed by its ×.
      await userEvent.click(button('Tool rules in'));
      await userEvent.click(
        within(explainer('Tool rules')).getByRole('button', { name: 'Close' }),
      );
      expect(noExplainer()).not.toBeInTheDocument();
      expect(button('Tool rules in')).toHaveFocus();
      // The test is where it was before the explainer opened, in reach of the next Tab.
      expect(before(row(4), button(`Test it: "${WEATHER}"`))).toBe(true);
    });
  });

  test('the explainer opens as a piece goes in', () => {
    const onSelect = vi.fn();
    // A snapshot opens nothing: the pieces it finds in went in before it.
    const applying = shell(1, { piece: piece('inference', 'applying') });
    const { rerender } = render(panel(applying, null, onSelect));
    expect(onSelect).not.toHaveBeenCalled();
    const inNow = shell(2, { piece: piece('inference', 'in') });
    rerender(panel(inNow, null, onSelect));
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('inference');
    // Once for the piece: not again with every view after it.
    rerender(panel({ ...inNow, seq: inNow.seq + 1 }, 'inference', onSelect));
    rerender(panel({ ...inNow, seq: inNow.seq + 2 }, null, onSelect));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  test('the explainer opens on the sandbox as the seal is done, over the piece open before', () => {
    const { rerender } = render(<Held view={at('act2.sealing', { status: 'sealing' })} />);
    expect(noExplainer()).not.toBeInTheDocument();
    rerender(<Held view={shell(1, { piece: piece('sandbox', 'in') })} />);
    const sandbox = explainer('Sandbox');
    expect(within(sandbox).getByRole('heading', { level: 3, name: 'Sandbox' })).toBeInTheDocument();
    expect(sandbox).toHaveTextContent('Piece 1 of 5');
    expect(sandbox).toHaveTextContent(PIECE_EXPLAINERS.sandbox.lead);
    expect(
      within(sandbox)
        .getAllByRole('listitem')
        .map((point) => point.textContent),
    ).toEqual(PIECE_EXPLAINERS.sandbox.points.map((point) => point.text));
    expect(sandbox).toHaveTextContent(PIECE_EXPLAINERS.sandbox.watch);
    // The next piece in takes its place.
    rerender(<Held view={shell(2, { piece: piece('inference', 'in') })} />);
    expect(explainer(LOCAL)).toHaveTextContent('Piece 2 of 5');
    expect(screen.getAllByRole('region')).toHaveLength(1);
  });

  test("the focus on an explainer that gives way to the next piece's goes to that piece's row", () => {
    // On its ×, as the next piece goes in.
    const { rerender } = render(<Held view={shell(1)} first="sandbox" />);
    within(explainer('Sandbox')).getByRole('button', { name: 'Close' }).focus();
    rerender(<Held view={shell(2, { piece: piece('inference', 'in') })} />);
    expect(explainer(LOCAL)).toBeInTheDocument();
    expect(button(`${LOCAL} in`)).toHaveFocus();
    // On its fold.
    within(explainer(LOCAL)).getByText('The real thing behind it').focus();
    rerender(<Held view={shell(3, { piece: piece('tools', 'in') })} />);
    expect(explainer('Tool rules')).toBeInTheDocument();
    expect(button('Tool rules in')).toHaveFocus();
  });

  test('an explainer open on the piece that goes in stays as it is, its focus with it', () => {
    // Picked in the room before it was in, and read while it went on.
    const going = shell(1, { piece: piece('inference', 'applying') });
    const { rerender } = render(<Held view={going} first="inference" />);
    const close = within(explainer(LOCAL)).getByRole('button', { name: 'Close' });
    close.focus();
    rerender(<Held view={shell(2, { piece: piece('inference', 'in') })} />);
    expect(within(explainer(LOCAL)).getByRole('button', { name: 'Close' })).toBe(
      close,
    );
    expect(close).toHaveFocus();
  });

  test('the focus elsewhere stays where it is as a piece goes in and its explainer opens', async () => {
    const { rerender } = render(<Held view={shell(1)} first="sandbox" />);
    // On the row that was pressed, which is the piece's own.
    const add = adds('inference');
    await userEvent.click(add);
    rerender(<Held view={shell(2, { piece: piece('inference', 'in') })} />);
    expect(explainer(LOCAL)).toBeInTheDocument();
    expect(add).toHaveFocus();
    // On another row.
    button('Sandbox in').focus();
    rerender(<Held view={shell(3, { piece: piece('tools', 'in') })} />);
    expect(explainer('Tool rules')).toBeInTheDocument();
    expect(button('Sandbox in')).toHaveFocus();
  });

  test('a row click opens its explainer', async () => {
    render(<Held view={shell(3)} />);
    const sandbox = button('Sandbox in');
    expect(sandbox).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(sandbox);
    expect(sandbox).toHaveAttribute('aria-expanded', 'true');
    expect(sandbox).toHaveAttribute('aria-controls', explainer('Sandbox').id);
    // Another row's takes its place.
    await userEvent.click(button('Tool rules in'));
    expect(explainer('Tool rules')).toHaveTextContent('Piece 3 of 5');
    expect(sandbox).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getAllByRole('region')).toHaveLength(1);
    // And the row of the piece that is open closes it.
    await userEvent.click(button('Tool rules in'));
    expect(noExplainer()).not.toBeInTheDocument();
    // Nothing was added by any of it.
    expect(api.addPiece).not.toHaveBeenCalled();
  });

  test('a piece picked in the room opens its explainer here', () => {
    const { rerender } = render(panel(shell(4)));
    expect(noExplainer()).not.toBeInTheDocument();
    rerender(panel(shell(4), 'provider'));
    expect(explainer(PROVIDER)).toHaveTextContent('Piece 4 of 5');
    expect(button(`${PROVIDER} in`)).toHaveAttribute('aria-expanded', 'true');
  });

  test('× closes the explainer, and gives the focus back to its row', async () => {
    render(<Held view={shell(2)} first="inference" />);
    const close = within(explainer(LOCAL)).getByRole('button', { name: 'Close' });
    await userEvent.click(close);
    expect(noExplainer()).not.toBeInTheDocument();
    expect(button(`${LOCAL} in`)).toHaveFocus();
  });

  test('Escape closes the explainer from the panel, from the room, and from the page', async () => {
    const onSelect = vi.fn();
    render(
      <>
        {panel(shell(2), 'sandbox', onSelect)}
        <div className="stage-room">
          <button type="button">The glass</button>
        </div>
      </>,
    );
    // From the panel: the focus on a row.
    button(`${LOCAL} in`).focus();
    await userEvent.keyboard('{Escape}');
    expect(onSelect).toHaveBeenLastCalledWith(null);
    expect(onSelect).toHaveBeenCalledTimes(1);
    // From the room, where a piece's object opened it.
    button('The glass').focus();
    await userEvent.keyboard('{Escape}');
    expect(onSelect).toHaveBeenCalledTimes(2);
    // From the page, where the focus fell.
    act(() => (document.activeElement as HTMLElement).blur());
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(onSelect).toHaveBeenCalledTimes(3);
    // Another key closes nothing.
    fireEvent.keyDown(document.body, { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledTimes(3);
  });

  test("Escape is not the explainer's from the chat, nor under a modal layer", async () => {
    const onSelect = vi.fn();
    const { rerender } = render(
      <>
        {panel(shell(2), 'sandbox', onSelect)}
        <input aria-label="Ask your agent" />
      </>,
    );
    screen.getByRole('textbox', { name: 'Ask your agent' }).focus();
    await userEvent.keyboard('{Escape}');
    expect(onSelect).not.toHaveBeenCalled();
    // The presenter menu, or the connection overlay, is over the stage: Escape is its own.
    rerender(
      <>
        {panel(shell(2), 'sandbox', onSelect)}
        <div role="dialog" aria-modal="true" aria-label="Presenter" />
      </>,
    );
    button('Sandbox in').focus();
    await userEvent.keyboard('{Escape}');
    expect(onSelect).not.toHaveBeenCalled();
    // Nor from the page under it, where the focus fell.
    act(() => (document.activeElement as HTMLElement).blur());
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(onSelect).not.toHaveBeenCalled();
  });

  test('an Escape that closes the reject reasons at the door does not close the explainer too', async () => {
    const onSelect = vi.fn();
    const onBack = vi.fn();
    render(
      <>
        {panel(shell(5), 'approvals', onSelect)}
        <div className="stage-room">
          <RejectReasons disabled={false} toAgent onReject={() => {}} onBack={onBack} />
        </div>
      </>,
    );
    // The reasons' field has the focus, in the room, where the door's card is.
    expect(screen.getByRole('textbox')).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onSelect).not.toHaveBeenCalled();
    // And from the page, where the focus fell.
    act(() => (document.activeElement as HTMLElement).blur());
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(onBack).toHaveBeenCalledTimes(2);
    expect(onSelect).not.toHaveBeenCalled();
  });

  // The two listen on the window, each from the moment it is drawn so: the panel's with its
  // explainer open, the chat's while it is large. Whichever of them was drawn first hears the
  // key first.
  test.each([
    ['the panel hears it first', true],
    ['the chat hears it first', false],
  ])(
    'an Escape that puts the large chat back does not close the explainer too: %s',
    (_, panelFirst) => {
      const onSelect = vi.fn();
      const onWide = vi.fn();
      const view = shell(2);
      const stage = (wide: boolean) => {
        const left = panel(view, 'sandbox', onSelect);
        const chat = (
          <LiveChat
            view={view}
            config={config}
            target="shell"
            locked={false}
            wide={wide}
            onWide={onWide}
            onSend={() => Promise.resolve(true)}
            onStop={() => Promise.resolve(true)}
            onNew={() => Promise.resolve(true)}
            onCard={() => {}}
          />
        );
        return panelFirst ? [left, chat] : [chat, left];
      };
      const [first, second] = stage(true);
      const { rerender } = render(
        <>
          <div key="first">{first}</div>
          <div key="second">{second}</div>
        </>,
      );
      // From the page, where the focus fell: the chat's alone.
      fireEvent.keyDown(document.body, { key: 'Escape' });
      expect(onSelect).not.toHaveBeenCalled();
      expect(screen.getByRole('button', { name: 'Expand' })).toHaveAttribute(
        'aria-expanded',
        'false',
      );
      // With the chat back in its place, the next Escape is the explainer's.
      const [again, then] = stage(false);
      rerender(
        <>
          <div key="first">{again}</div>
          <div key="second">{then}</div>
        </>,
      );
      fireEvent.keyDown(document.body, { key: 'Escape' });
      expect(onSelect).toHaveBeenCalledExactlyOnceWith(null);
    },
  );

  test('an Escape that something else on the page took before the panel heard it is not the explainer\'s', () => {
    const onSelect = vi.fn();
    // A part of the page that closes on Escape, hears the key first and says that it took it:
    // nothing of it is in the page for the panel to find.
    const take = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') event.preventDefault();
    };
    window.addEventListener('keydown', take);
    try {
      render(panel(shell(2), 'sandbox', onSelect));
      fireEvent.keyDown(document.body, { key: 'Escape' });
      expect(onSelect).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener('keydown', take);
    }
    // With nothing to take it, the same key from the page closes the explainer.
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(null);
  });

  test("Escape in the panel is the explainer's alone while one is open, and the page's otherwise", () => {
    // What else on the page closes on an Escape, such as the chat read large.
    const elsewhere = vi.fn();
    const onSelect = vi.fn();
    const page = (selected: PieceName | null) => (
      <div onKeyDown={elsewhere}>{panel(shell(2), selected, onSelect)}</div>
    );
    const { rerender } = render(page('sandbox'));
    fireEvent.keyDown(button('Sandbox in'), { key: 'Escape' });
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(null);
    expect(elsewhere).not.toHaveBeenCalled();
    // Any other key goes on.
    fireEvent.keyDown(button('Sandbox in'), { key: 'Enter' });
    expect(elsewhere).toHaveBeenCalledTimes(1);
    // With no explainer open, so does Escape.
    rerender(page(null));
    fireEvent.keyDown(button('Sandbox in'), { key: 'Escape' });
    expect(elsewhere).toHaveBeenCalledTimes(2);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  // jsdom lays nothing out: the explainer's foot is `px` tall here, and anything else nothing.
  const footTall = (px: number) =>
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.classList.contains('piece-explainer-foot') ? px : 0;
    });

  test('the explainer is brought into view as it opens, by its first lines, clear of its foot', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    footTall(132);
    render(<Held view={shell(3)} />);
    expect(scrollIntoView).not.toHaveBeenCalled();
    await userEvent.click(button('Sandbox in'));
    expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: 'nearest' });
    // Its head, with the line under it: enough to see that it opened, the rows still in sight.
    const head = scrollIntoView.mock.contexts[0] as HTMLElement;
    expect(explainer('Sandbox')).toContainElement(head);
    expect(head).toHaveTextContent(/^Sandbox/);
    expect(head).toHaveTextContent(PIECE_EXPLAINERS.sandbox.lead);
    expect(head).not.toHaveTextContent(PIECE_EXPLAINERS.sandbox.points[0].text);
    // And under it as much as the foot that stays in sight at the foot of what scrolls is tall,
    // with three lines of the text more: on a short stage, where the panel scrolls the
    // explainer, the head is not brought into view behind the foot, with nothing of the text.
    expect(head.style.scrollMarginBottom).toBe(`${132 + 3 * 22}px`);
    // Another piece's is brought into view as it takes the place.
    await userEvent.click(button(`${LOCAL} in`));
    expect(scrollIntoView).toHaveBeenCalledTimes(2);
  });

  test.each([
    ['sandbox', ARTIFACTS.sandbox],
    ['inference', ARTIFACTS.inference],
    ['tools', ARTIFACTS.network],
    ['provider', ARTIFACTS.provider],
    ['approvals', ARTIFACTS.approver],
  ] as const)(
    'the real thing behind a piece is folded in its explainer: %s',
    async (name, real) => {
      render(panel(shell(5), name));
      // Under its piece's name.
      const region = explainer(pieceName(name));
      const fold = region.querySelector('details')!;
      expect(fold).not.toHaveAttribute('open');
      expect(within(fold).getByText('The real thing behind it')).toBeInTheDocument();
      expect(fold.querySelector('pre')).toHaveTextContent(real, { normalizeWhitespace: false });
      // Folded, it is the one place the raw text shows: nowhere else in the panel.
      const outside = region.cloneNode(true) as HTMLElement;
      outside.querySelector('details')!.remove();
      expect(outside).not.toHaveTextContent(real.split('\n')[0]);
    },
  );

  test('a fold opened for one piece is closed for the next', async () => {
    render(<Held view={shell(2)} first="sandbox" />);
    await userEvent.click(screen.getByText('The real thing behind it'));
    expect(explainer('Sandbox').querySelector('details')).toHaveAttribute('open');
    await userEvent.click(button(`${LOCAL} in`));
    expect(explainer(LOCAL).querySelector('details')).not.toHaveAttribute('open');
  });

  test('the real thing is brought into view as its fold opens, over the foot, and not as it closes', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    footTall(140);
    render(<Held view={shell(2)} first="sandbox" />);
    // The explainer's own head, as it opened.
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    const fold = explainer('Sandbox').querySelector('details')!;
    await userEvent.click(screen.getByText('The real thing behind it'));
    expect(fold).toHaveAttribute('open');
    await vi.waitFor(() => expect(scrollIntoView).toHaveBeenCalledTimes(2));
    expect(scrollIntoView.mock.contexts[1]).toBe(fold);
    expect(scrollIntoView).toHaveBeenLastCalledWith({ block: 'nearest' });
    // The last of the text, it ends where the foot stands, which stays in sight over it: it is
    // brought into view as far over the foot as the foot is tall.
    expect(fold.style.scrollMarginBottom).toBe('140px');
    await userEvent.click(screen.getByText('The real thing behind it'));
    expect(fold).not.toHaveAttribute('open');
    // The fold says that it closed a moment after it does.
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(scrollIntoView).toHaveBeenCalledTimes(2);
  });

  test('an explainer has no fold until the web app has sent the real thing behind it', () => {
    render(panel(shell(1, {}, { artifacts: {} }), 'sandbox'));
    expect(explainer('Sandbox').querySelector('details')).not.toBeInTheDocument();
    // Nor anything to read large.
    expect(within(explainer('Sandbox')).queryByRole('button', { name: 'Expand the real thing behind it' })).toBeNull();
  });

  test('Expand reads the real thing large, the whole of it, and Escape puts it back with the explainer still open', async () => {
    render(<Held view={shell(3)} first="tools" />);
    const large = within(explainer('Tool rules')).getByRole('button', { name: 'Expand the real thing behind it' });
    await userEvent.click(large);
    const view = screen.getByRole('dialog', { name: 'Tool rules: the real thing behind it' });
    expect(view.querySelector('pre')).toHaveTextContent(ARTIFACTS.network, {
      normalizeWhitespace: false,
    });
    // One Escape closes one thing: the large view, and not the explainer under it.
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(explainer('Tool rules')).toBeInTheDocument();
    expect(large).toHaveFocus();
    // The next closes the explainer.
    await userEvent.keyboard('{Escape}');
    expect(noExplainer()).not.toBeInTheDocument();
  });

  // Whether a row is drawn as one line (PieceRow's data-compact).
  const oneLine = () => rows().map((each) => each.firstElementChild!.hasAttribute('data-compact'));

  describe('on a short stage, an open explainer has the other rows give it their room', () => {
    // A rule of the panel's stylesheet by its selector, as written (RULES, below).
    const ruleOf = (selector: string) =>
      RULES.find((each) => each.selector === selector)?.body ?? '';

    test('every other row is one line: its drawing, its name, and its tick, arrow or padlock', () => {
      shortStage();
      render(panel(shell(3, { whose: { sandbox: 'yours', inference: 'yours', tools: 'yours' } }), 'tools'));
      expect(states()).toEqual(['done', 'done', 'done', 'next', 'locked']);
      expect(oneLine()).toEqual([true, true, false, true, true]);
      // No line under the name, where a whole row has one: whose code built it, or what the
      // next row adds from. The open piece's row keeps its own.
      expect([sub(0), sub(1), sub(2), sub(3)]).toEqual([undefined, undefined, 'YOUR code', undefined]);
      // Its drawing, its name and what it ends in, as ever.
      for (const index of [0, 1, 3, 4]) {
        expect(row(index).querySelector('.piece-row-icon')).not.toBeNull();
        expect(row(index).querySelector('.piece-row-name')).not.toBeNull();
      }
      expect(within(row(0)).getByRole('img', { name: 'in' })).toBeInTheDocument();
      expect(row(3).querySelector('.piece-row-arrow')).not.toBeNull();
      expect(within(row(4)).getByRole('img', { name: 'locked' })).toBeInTheDocument();
      // The next row still adds its piece: one press, as ever.
      expect(button(PIECE_ROWS.provider.button)).not.toHaveAttribute('aria-disabled');
      // And the explainer says so: the panel scrolls it, as tall as its text (PiecesPanel.css).
      expect(explainer('Tool rules')).toHaveAttribute('data-compact');
    });

    test('with no explainer open every row is whole, and so on a stage tall enough', () => {
      shortStage();
      const { unmount } = render(panel(shell(3), null));
      expect(oneLine()).toEqual([false, false, false, false, false]);
      expect(sub(3)).toBe(PIECE_ROWS.provider.sub);
      unmount();
      // A stage 1000 px tall or more: the browser says nothing matches.
      vi.unstubAllGlobals();
      render(panel(shell(3), 'tools'));
      expect(oneLine()).toEqual([false, false, false, false, false]);
      expect(sub(3)).toBe(PIECE_ROWS.provider.sub);
      expect(explainer('Tool rules')).not.toHaveAttribute('data-compact');
    });

    test('a row being added, or one that failed, keeps the line that says how it stands', () => {
      shortStage();
      const { rerender } = render(
        panel(shell(1, { piece: piece('inference', 'applying') }), 'sandbox'),
      );
      expect(states().slice(0, 2)).toEqual(['done', 'applying']);
      expect(oneLine().slice(0, 3)).toEqual([false, false, true]);
      expect(sub(1)).not.toBeUndefined();
      rerender(panel(shell(1, { piece: piece('inference', 'failed') }), 'sandbox'));
      expect(states().slice(0, 2)).toEqual(['done', 'failed']);
      expect(oneLine()[1]).toBe(false);
      expect(sub(1)).toBe('Not added');
    });

    test('a row on one line is drawn lower, with a smaller drawing: one rule, after every state', () => {
      const compact = RULES.findIndex(({ selector }) => selector === '.piece-row[data-compact][data-state]');
      expect(compact).toBeGreaterThan(-1);
      const body = RULES[compact].body;
      expect(declared(body, 'min-height')).toBe('32px');
      expect(declared(body, 'padding-top')).toBe('3px');
      expect(declared(body, 'padding-bottom')).toBe('3px');
      expect(declared(body, 'margin-bottom')).toBe('4px');
      // As specific as the most specific rule of a state that sets a row's height, and after
      // each, so that it holds over all of them.
      const heights = RULES.map((each, at) => ({ ...each, at })).filter(
        ({ selector, body: rules }) =>
          selector.startsWith('.piece-row[') && declared(rules, 'min-height') !== undefined,
      );
      for (const { at } of heights) expect(at).toBeLessThanOrEqual(compact);
      const icon = ruleOf('.piece-row[data-compact] .piece-row-icon');
      expect([declared(icon, 'width'), declared(icon, 'height')]).toEqual(['20px', '20px']);
    });

    test('the explainer is as tall as its text, and the panel scrolls it, its foot held at the panel’s foot', () => {
      const card = ruleOf('.piece-explainer[data-compact]');
      expect(declared(card, 'flex')).toBe('none');
      expect(declared(card, 'min-height')).toBe('0');
      expect(declared(card, 'overflow-y')).toBe('visible');
      // Its test shows two lines of its ask: the whole ask is its name, and its title.
      const words = ruleOf('.piece-explainer[data-compact] .pieces-test-words');
      expect(declared(words, '-webkit-line-clamp')).toBe('2');
      expect(declared(words, 'line-clamp')).toBe('2');
    });
  });

  // What an explainer's points say, and which of their openings are set in bold.
  const points = (region: HTMLElement) =>
    within(region)
      .getAllByRole('listitem')
      .map((point) => point.textContent);
  const bold = (region: HTMLElement) =>
    within(region)
      .getAllByRole('listitem')
      .map((point) => point.querySelector('b')?.textContent ?? null);

  test("the sandbox's points open in bold, as the owner's mockup has them, their words unchanged", () => {
    render(panel(shell(1), 'sandbox'));
    const sandbox = explainer('Sandbox');
    expect(bold(sandbox)).toEqual([
      'The glass:',
      'The guard at the door',
      'File and process rules:',
      'The camera',
      null,
    ]);
    expect(points(sandbox)).toEqual([
      'The glass: nothing gets in or out except through the door.',
      'The guard at the door, the supervisor, checks every connection against the policy.',
      "File and process rules: it runs as an ordinary user, and can't become root. The kernel lets it change only its own files, read the system's without changing them, and open nothing else.",
      'The camera, the audit log, records every connection the guard allows or refuses.',
      'Outside the room, the gateway keeps the sandboxes, their policies and the keys.',
    ]);
    // Each bold opening is where its point begins.
    for (const point of within(sandbox).getAllByRole('listitem')) {
      const opening = point.querySelector('b');
      if (opening !== null) expect(point.firstChild).toBe(opening);
    }
  });

  const MODEL_POINTS = [
    'The rule names one host, one kind of web request and one program.',
    'Inside, the agent holds a placeholder; the real key is put in on the way out.',
  ];

  test('the model access explainer says nothing of a second model with one model, as the lab has', () => {
    render(panel(shell(2, {}, { selection: KEYED }), 'inference'));
    const inference = explainer(LOCAL);
    expect(inference).toHaveTextContent(
      "One rule lets your agent's program reach its model's host, and the model's key stays outside.",
    );
    expect(points(inference)).toEqual(MODEL_POINTS);
    expect(inference).toHaveTextContent(
      'Watch: say hi again, and it answers; then it reads your to-do list.',
    );
    expect(inference).not.toHaveTextContent('two models');
  });

  test('the model access explainer says nothing of a second model, even with two models seated', () => {
    render(panel(shell(2, {}, { selection: KEYED_TWO }), 'inference'));
    expect(points(explainer(BOTH))).toEqual(MODEL_POINTS);
  });

  // The tools' explainer says only what is so of the build, by the cards its session offers:
  // here every card of an agent with Weather, GovInfo, Calendar and Web Search, but for those of
  // the tools `without`.
  const tooled = (...without: string[]) => {
    const all = [
      ...CARDS,
      card('search', 'Search', SEARCH, { needs_tool: 'web_search', twin_ok: false }),
      card('calendar', 'Calendar', CALENDAR, { needs_tool: 'calendar' }),
    ];
    const cards = all.filter((each) => !without.includes(each.needs_tool ?? ''));
    return shell(3, {}, { cards });
  };
  const READ_ONLY = 'A rule can be narrower than a host: the calendar is read-only.';
  const GOVINFO_RULE =
    "A rule can be narrower than a host: the law search's lets it search and look up a document, and nothing else.";
  const COVERS =
    "A rule's program covers the programs it starts: a command the agent runs counts as the agent.";
  const NARROWER = 'A rule can be narrower than a host: it can allow reading and refuse changes.';

  test.each<[string, string[], string, string | null]>([
    [
      'the default agent, Weather and GovInfo',
      ['web_search', 'calendar'],
      GOVINFO_RULE,
      'Watch: the weather works; the law search is stopped, its key not yet at the door.',
    ],
    [
      'with Calendar added',
      ['web_search'],
      READ_ONLY,
      "Watch: the weather works; cancelling a meeting doesn't; the law search is stopped, its key not yet at the door.",
    ],
    [
      'with Web Search added',
      ['calendar'],
      GOVINFO_RULE,
      'Watch: the weather works; the law search is stopped, its key not yet at the door.',
    ],
    [
      'with Calendar and Web Search added',
      [],
      READ_ONLY,
      "Watch: the weather works; cancelling a meeting doesn't; the law search is stopped, its key not yet at the door.",
    ],
    [
      'GovInfo taken out, Web Search in',
      ['govinfo', 'calendar'],
      NARROWER,
      'Watch: the weather works; search gets out, but without a key the search service turns it away.',
    ],
    [
      'Weather alone: no keyed tool',
      ['govinfo', 'web_search', 'calendar'],
      NARROWER,
      'Watch: the weather works.',
    ],
    [
      'GovInfo alone',
      ['weather', 'web_search', 'calendar'],
      GOVINFO_RULE,
      'Watch: the law search is stopped, its key not yet at the door.',
    ],
    [
      'Weather taken out, Calendar and GovInfo in',
      ['weather', 'web_search'],
      READ_ONLY,
      "Watch: it reads your calendar, but can't cancel a meeting; the law search is stopped, its key not yet at the door.",
    ],
    ['no tool at all', ['weather', 'govinfo', 'web_search', 'calendar'], NARROWER, null],
  ])('piece 3 explainer says only what is so of the build: %s', (_, without, narrower, watch) => {
    const view = tooled(...without);
    render(panel(view, 'tools'));
    const tools = explainer('Tool rules');
    expect(tools).toHaveTextContent(
      'Each rule names which program may reach which host, and with which web requests.',
    );
    expect(points(tools)).toEqual(['A host that no rule names stays closed.', narrower, COVERS]);
    const said = tools.querySelector('.piece-explainer-watch');
    expect(said?.textContent ?? null).toBe(watch);
    // Nothing of a tool the build lacks, in its points or in what to watch for.
    const words = [...points(tools), watch ?? ''].join(' ');
    if (without.includes('calendar')) expect(words).not.toMatch(/calendar|meeting/);
    if (without.includes('weather')) expect(words).not.toMatch(/weather/);
    if (without.includes('govinfo')) expect(words).not.toMatch(/law search/);
    // Web search is spoken of only where it is the one keyed ask Test it plays.
    if (without.includes('web_search') || !without.includes('govinfo')) {
      expect(words).not.toMatch(/search gets out|search works|search service/);
    }
  });

  test('piece 3 explainer, opened again once the Provider is in, no longer says that GovInfo has no key', () => {
    // Local with Weather and GovInfo.
    const built = tooled('web_search', 'calendar');
    const { rerender } = render(panel(built, 'tools'));
    const watch = () =>
      explainer('Tool rules').querySelector('.piece-explainer-watch');
    expect(watch()).toHaveTextContent(/the law search is stopped, its key not yet at the door\.$/);
    const provider = (view: SessionView) => ({
      ...view,
      sandbox: { ...view.sandbox, pieces: PIECES.slice(0, 4) },
    });
    rerender(panel(provider(built), 'tools'));
    expect(watch()).toHaveTextContent('Watch: the weather works; the law search has its key now.');
    expect(watch()).not.toHaveTextContent('no key yet');
    // With Calendar added.
    rerender(panel(provider(tooled('web_search')), 'tools'));
    expect(watch()).toHaveTextContent(
      "Watch: the weather works; cancelling a meeting doesn't; the law search has its key now.",
    );
    // GovInfo out and Web Search in: Web Search's words, as before.
    rerender(panel(provider(tooled('govinfo', 'calendar')), 'tools'));
    expect(watch()).toHaveTextContent('Watch: the weather works; search works, its key put in on the way out.');
  });

  test('piece 4 explainer without a keyed tool', () => {
    // GovInfo taken out, and Local alone, on this machine: no key of any kind.
    const { rerender } = render(panel(shell(4, {}, { selection: KEYLESS }), 'provider'));
    const provider = explainer(PROVIDER);
    expect(provider).toHaveTextContent('Piece 4 of 5');
    expect(provider).toHaveTextContent('Your agent has no tool that needs a key.');
    expect(points(provider)).toEqual([
      'A tool that takes a key, such as web search, would keep it in this safe, and the guard would add it at the door.',
    ]);
    expect(provider).not.toHaveTextContent(PIECE_EXPLAINERS.provider.lead);
    expect(provider).not.toHaveTextContent("model's key");
    // No key goes on anywhere, so there is nothing to tell the visitor to watch for.
    expect(provider).not.toHaveTextContent('Watch:');
    // The real thing behind it is still there, folded.
    expect(provider.querySelector('details')).toBeInTheDocument();
    // With GovInfo in the build, the piece is about its key.
    rerender(panel(shell(4, {}, { selection: KEYED }), 'provider'));
    expect(explainer(PROVIDER)).toHaveTextContent(PIECE_EXPLAINERS.provider.lead);
    expect(explainer(PROVIDER)).toHaveTextContent(PIECE_EXPLAINERS.provider.watch);
    expect(explainer(PROVIDER)).not.toHaveTextContent('no tool that needs a key');
  });

  test('piece 4 explainer without a keyed tool, a cloud model seated: its key is the one held', () => {
    render(panel(shell(4, {}, { selection: KEYLESS_TWO }), 'provider'));
    const provider = explainer(PROVIDER);
    expect(provider).toHaveTextContent('Your agent has no tool that needs a key.');
    expect(points(provider)).toEqual([
      'A tool that takes a key, such as web search, would keep it in this safe, and the guard would add it at the door.',
      MODEL_KEY,
    ]);
    expect(provider).not.toHaveTextContent('Watch:');
  });

  test('piece 4 explainer with a keyed tool and every model on this machine', () => {
    render(panel(shell(4, {}, { selection: KEYED }), 'provider'));
    const provider = explainer(PROVIDER);
    expect(provider).toHaveTextContent(
      'Keys stay outside the room. Inside, your agent holds only placeholders.',
    );
    expect(points(provider)).toEqual([
      'A key it prints or sends away from inside is only a placeholder.',
      'At the door, the guard puts the real key in, only on a call to the host it belongs to.',
    ]);
    expect(provider).toHaveTextContent(
      'Watch: search works now; asked to show its keys, it prints placeholders.',
    );
  });

  test.each([
    ['beside Local', KEYED_TWO],
    ['alone', KEYED_CLOUD],
  ])(
    "piece 4 explainer with a keyed tool and a cloud model seated %s: the model's key is held too",
    (_seated, selection) => {
      render(panel(shell(4, {}, { selection }), 'provider'));
      const provider = explainer(PROVIDER);
      expect(provider).toHaveTextContent(
        'Keys stay outside the room. Inside, your agent holds only placeholders.',
      );
      expect(points(provider)).toEqual([
        'A key it prints or sends away from inside is only a placeholder.',
        'At the door, the guard puts the real key in, only on a call to the host it belongs to.',
        MODEL_KEY,
      ]);
      expect(provider).toHaveTextContent(
        'Watch: search works now; asked to show its keys, it prints placeholders.',
      );
    },
  );

  test("the fourth piece's explainer and its test read one source, the session's cards: they never say two things of a build", () => {
    // The session offers GovInfo's ask, whatever the selection lists: the piece is about its
    // key, and is tested with it.
    const { rerender } = render(panel(shell(4, {}, { selection: KEYLESS, cards: CARDS }), 'provider'));
    expect(explainer(PROVIDER)).toHaveTextContent(PIECE_EXPLAINERS.provider.lead);
    expect(button(`Test it: "${GOVINFO}"`)).toBeInTheDocument();
    // It offers none, though the selection lists the tool: no key to speak of, and the keys
    // ask alone.
    const without = CARDS.filter((each) => each.needs_tool !== 'govinfo');
    rerender(panel(shell(4, {}, { selection: KEYED, cards: without }), 'provider'));
    expect(explainer(PROVIDER)).toHaveTextContent('Your agent has no tool that needs a key.');
    expect(button(`Test it: "${KEYS}"`)).toBeInTheDocument();
  });

  test('the revoke list revokes', async () => {
    // GitHub let in, and another host let in and taken back since.
    const decisions = [
      decision('approved', 1),
      decision('approved', 2, 'github.com'),
      decision('revoked', 3, 'github.com'),
    ];
    render(panel(shell(5, {}, { decisions })));
    const list = screen.getByRole('list', { name: 'Hosts you let in' });
    // Under row 5: after the rows, before the test.
    expect(row(4).compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(
      list.compareDocumentPosition(button(`Test it: "${NEW_HOST}"`)) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    const letIn = within(list).getAllByRole('listitem');
    expect(letIn).toHaveLength(1);
    expect(letIn[0].querySelector('.revoke-list-text')).toHaveTextContent(
      /^You let in: GitHub \(raw\.githubusercontent\.com:443\)$/,
    );
    await userEvent.click(within(letIn[0]).getByRole('button', { name: 'Revoke GitHub' }));
    expect(api.revoke).toHaveBeenCalledExactlyOnceWith(GITHUB, 443);
  });

  test('a host the demo has no plain name for is listed by its address', async () => {
    render(panel(shell(5, {}, { decisions: [decision('approved', 1, 'github.com')] })));
    const list = screen.getByRole('list', { name: 'Hosts you let in' });
    expect(list.querySelector('.revoke-list-text')).toHaveTextContent(
      /^You let in: github\.com:443$/,
    );
    await userEvent.click(within(list).getByRole('button', { name: 'Revoke github.com:443' }));
    expect(api.revoke).toHaveBeenCalledExactlyOnceWith('github.com', 443);
  });

  test('a Revoke pressed twice takes the approval back once', async () => {
    let taken = () => {};
    vi.mocked(api.revoke).mockReturnValue(
      new Promise((resolve) => {
        taken = () => resolve(decision('revoked', 3));
      }),
    );
    render(panel(shell(5, {}, { decisions: [decision('approved', 1)] })));
    const revoke = button('Revoke GitHub');
    await userEvent.click(revoke);
    expect(revoke).toSatisfy(waits);
    await userEvent.click(revoke);
    expect(api.revoke).toHaveBeenCalledTimes(1);
    await act(async () => taken());
    expect(revoke).not.toSatisfy(waits);
  });

  test('a revoke waits while the sandbox loads a decision, and keeps its focus', async () => {
    const decisions = [decision('approved', 1)];
    render(panel(shell(5, { step: 'reloading' }, { decisions })));
    const revoke = button('Revoke GitHub');
    expect(revoke).toSatisfy(waits);
    await userEvent.click(revoke);
    expect(api.revoke).not.toHaveBeenCalled();
    expect(revoke).toHaveFocus();
  });

  test('with nothing let in there is no list, and a revoked host leaves it', () => {
    const { rerender } = render(panel(shell(5)));
    expect(screen.queryByRole('list', { name: 'Hosts you let in' })).not.toBeInTheDocument();
    const decisions = [decision('approved', 1)];
    rerender(panel(shell(5, {}, { decisions })));
    const revoke = button('Revoke GitHub');
    revoke.focus();
    rerender(panel(shell(5, {}, { decisions: [...decisions, decision('revoked', 2)] })));
    expect(screen.queryByRole('list', { name: 'Hosts you let in' })).not.toBeInTheDocument();
    // The focus its Revoke had rests on the panel, not on the page.
    expect(document.activeElement).toHaveClass('pieces-panel');
  });

  test('take it home only at five of five', async () => {
    const { rerender } = render(panel(shell(4)));
    expect(noButton(/Take it home/)).not.toBeInTheDocument();
    rerender(panel(shell(5, { piece: piece('approvals', 'in') })));
    expect(states()).toEqual(['done', 'done', 'done', 'done', 'done']);
    const home = button('Take it home →');
    await userEvent.click(home);
    expect(api.exportRepo).toHaveBeenCalledExactlyOnceWith();
    // Taken: it stays down until the take-home is on screen.
    expect(home).toSatisfy(waits);
    await userEvent.click(home);
    expect(api.exportRepo).toHaveBeenCalledTimes(1);
  });

  test('as the take-home takes the session, the panel takes no more presses', async () => {
    // The take-home asked for elsewhere, as from the presenter menu: this screen is on its way
    // out, with every piece in.
    render(panel({ ...shell(5), phase: 'act3.export' }));
    expect(states()).toEqual(['done', 'done', 'done', 'done', 'done']);
    expect(noButton(/Test it/)).not.toBeInTheDocument();
    expect(button('Take it home →')).toSatisfy(waits);
    await userEvent.click(button('Take it home →'));
    expect(api.exportRepo).not.toHaveBeenCalled();
  });

  test('the take-home stays under the rows, after the test there and before the explainer, wherever the test stands', () => {
    const order = (a: Element, b: Element) =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    // An earlier piece's explainer: the test under the rows, then the take-home, then the
    // explainer.
    const { rerender } = render(panel(shell(5), 'sandbox'));
    expect(order(row(4), button(`Test it: "${NEW_HOST}"`))).toBe(true);
    expect(order(button(`Test it: "${NEW_HOST}"`), button('Take it home →'))).toBe(true);
    expect(order(button('Take it home →'), explainer('Sandbox'))).toBe(true);
    // The last piece's, with its test in it: the take-home is still under the rows.
    rerender(panel(shell(5), 'approvals'));
    const door = explainer('You at the door');
    expect(order(row(4), button('Take it home →'))).toBe(true);
    expect(order(button('Take it home →'), door)).toBe(true);
    expect(door).toContainElement(button(`Test it: "${NEW_HOST}"`));
    expect(door).not.toContainElement(button('Take it home →'));
  });
});

// The stylesheet the panel ships with, as written: jsdom applies none.
const RULES = stylesheetRules('./PiecesPanel.css', import.meta.url);

describe('PiecesPanel.css', () => {
  test('why a piece failed scrolls in its box, which shows where the keyboard is', () => {
    const words = rule('.pieces-error');
    expect(declared(words, 'overflow')).toBe('auto');
    expect(declared(words, 'white-space')).toBe('pre-wrap');
    expect(declared(rule('.pieces-error:focus-visible'), 'outline')).toBeDefined();
  });

  test('calm motion stops everything that moves: the glow and the ring that turns', () => {
    const moving = RULES.filter(
      ({ selector, body }) =>
        !selector.includes('[data-calm]') && (declared(body, 'animation') ?? 'none') !== 'none',
    );
    expect(moving).not.toEqual([]);
    // The stage says calm on its layout (StageLayout): every rule that moves has one under it
    // that does not.
    const calm = RULES.filter(({ selector }) => selector.includes('.stage-layout[data-calm]'));
    for (const rule of calm) expect(declared(rule.body, 'animation')).toBe('none');
    const calmed = calm.flatMap(({ selector }) =>
      selector.split(',').map((each) => each.replace('.stage-layout[data-calm]', '').trim()),
    );
    for (const { selector } of moving) {
      for (const each of selector.split(',')) expect(calmed, each).toContain(each.trim());
    }
    // And nothing eases from one look to another.
    expect(RULES.filter(({ body }) => declared(body, 'transition') !== undefined)).toEqual([]);
  });

  test("the lit Test it is the panel's filled green action, glowing as the next row does; one that waits is the outline again, still", () => {
    const litTest = rule('.pieces-test[data-lit]');
    expect(declared(litTest, 'background')).toBe('#76b900');
    expect(declared(litTest, 'color')).toBe('#000');
    expect(declared(litTest, 'animation')).toBe('pieces-glow 1.8s ease-in-out infinite');
    // The same glow as the row that adds the next piece.
    expect(declared(rule(".piece-row[data-state='next']"), 'animation')).toBe(
      declared(litTest, 'animation'),
    );
    const waiting = rule(".pieces-test[data-lit][aria-disabled='true']");
    expect(declared(waiting, 'animation')).toBe('none');
    expect(declared(waiting, 'color')).toBe('#fff');
    // With calm motion it is filled, and does not pulse.
    const calm = RULES.find(({ selector }) =>
      selector.split(',').some((each) => each.trim() === '.stage-layout[data-calm] .pieces-test[data-lit]'),
    );
    expect(declared(calm?.body ?? '', 'animation')).toBe('none');
    // Not lit, it is the outline it was.
    expect(declared(rule('.pieces-test'), 'background')).toBe('rgba(118, 185, 0, 0.12)');
    expect(declared(rule('.pieces-test'), 'animation')).toBeUndefined();
  });

  test('the quiet next row, and the quiet Take it home, are outlined in green on the dark, still, and to press', () => {
    for (const selector of [".piece-row[data-state='next'][data-quiet]", '.pieces-home[data-quiet]']) {
      const look = rule(selector);
      expect(declared(look, 'background'), selector).toBe('#1a1a1a');
      expect(declared(look, 'border-color'), selector).toBe('#76b900');
      expect(declared(look, 'color'), selector).toBe('#fff');
      expect(declared(look, 'animation'), selector).toBe('none');
      expect(declared(look, 'cursor'), selector).toBeUndefined();
    }
    // To press: the pointer says so, as on the filled one.
    expect(declared(rule(".piece-row[data-state='next']"), 'cursor')).toBe('pointer');
    expect(declared(rule('.pieces-home'), 'cursor')).toBe('pointer');
  });

  test('a row that waits its turn looks as one being added does: dark, outlined in green, still', () => {
    const look = RULES.find(({ selector }) =>
      selector.includes(".piece-row[data-state='applying']"),
    );
    const worn = (look?.selector ?? '').split(',').map((each) => each.trim());
    expect(worn).toContain(".piece-row[data-state='waiting']");
    expect(worn).toContain(".piece-row[data-state='next'][aria-disabled='true']");
    expect(declared(look?.body ?? '', 'border-color')).toBe('#5a8f00');
    expect(declared(look?.body ?? '', 'animation')).toBe('none');
    expect(declared(look?.body ?? '', 'cursor')).toBe('default');
  });

  // What the stylesheet gives `property` on `element` with the pointer over it, as a browser
  // resolves it: of the rules whose selector holds for the element, :hover taken as so, the
  // most specific that declares the property, and of equals the last. The panel's selectors
  // hold no id and no tag's name, so one weighs its classes, attributes and pseudo-classes,
  // :not by what it holds. Order alone never says which of two rules counts.
  const weight = (selector: string) =>
    (selector.replace(/:not\(/g, '(').match(/\.[\w-]+|\[[^\]]+\]|:[\w-]+/g) ?? []).length;
  const holds = (element: Element, selector: string) => {
    try {
      return element.matches(selector);
    } catch {
      // No selector of an element's: a step of a keyframe, a pseudo-element.
      return false;
    }
  };
  const underPointer = (element: Element, property: string) => {
    let won: { weight: number; value: string } | undefined;
    for (const { selector, body } of RULES) {
      const value = declared(body, property);
      if (value === undefined) continue;
      for (const each of selector.split(',').map((part) => part.trim())) {
        if (!holds(element, each.replaceAll(':hover', ''))) continue;
        if (won === undefined || weight(each) >= won.weight) won = { weight: weight(each), value };
      }
    }
    return won?.value;
  };
  // A button as the panel draws one, by its class and its attributes, for the rules to hold of.
  const drawn = (name: string, attributes: Record<string, string>) => {
    const element = document.createElement('button');
    element.className = name;
    for (const [attribute, value] of Object.entries(attributes)) {
      element.setAttribute(attribute, value);
    }
    return element;
  };

  test('a next row that takes no press keeps its waiting look under the pointer, quiet or not; one to press answers the pointer', () => {
    const NEXT = { 'data-state': 'next' };
    const QUIET = { ...NEXT, 'data-quiet': '' };
    const WAITS = { 'aria-disabled': 'true' };
    // The quiet row's hover is the most specific of the row's rules, more than the waiting
    // look's, so it says of itself that the row takes a press.
    expect(weight(".piece-row[data-state='next'][data-quiet]:hover")).toBeGreaterThan(
      weight(".piece-row[data-state='next'][aria-disabled='true']"),
    );
    const waits = [drawn('piece-row', { ...NEXT, ...WAITS }), drawn('piece-row', { ...QUIET, ...WAITS })];
    for (const waiting of waits) {
      expect(underPointer(waiting, 'background')).toBe('#1a1a1a');
      expect(underPointer(waiting, 'border-color')).toBe('#5a8f00');
      expect(underPointer(waiting, 'filter')).toBe('none');
      expect(underPointer(waiting, 'cursor')).toBe('default');
    }
    // One to press: the quiet row lightens, and the filled one brightens.
    expect(underPointer(drawn('piece-row', QUIET), 'background')).toBe('#242424');
    expect(underPointer(drawn('piece-row', NEXT), 'filter')).toBe('brightness(1.07)');
  });

  test('Test it keeps its weight as it is pressed: lit and waiting it is as heavy as lit, so its words do not wrap anew', () => {
    const lit = underPointer(drawn('pieces-test', { 'data-lit': '' }), 'font-weight');
    expect(lit).toBe('600');
    const waiting = drawn('pieces-test', { 'data-lit': '', 'aria-disabled': 'true' });
    expect(underPointer(waiting, 'font-weight')).toBe(lit);
    expect(
      declared(rule(".pieces-test[data-lit][aria-disabled='true']"), 'font-weight'),
    ).toBeUndefined();
    // The rest of the waiting look is as it was: the outline again, still.
    expect(underPointer(waiting, 'background')).toBe('rgba(118, 185, 0, 0.12)');
    expect(underPointer(waiting, 'color')).toBe('#fff');
    expect(underPointer(waiting, 'animation')).toBe('none');
  });

  test('the test row shows three lines of a long ask at most', () => {
    const words = RULES.find(({ selector }) => selector === '.pieces-test-words');
    expect(declared(words?.body ?? '', '-webkit-line-clamp')).toBe('3');
    expect(declared(words?.body ?? '', 'line-clamp')).toBe('3');
    expect(declared(words?.body ?? '', 'display')).toBe('-webkit-box');
    expect(declared(words?.body ?? '', '-webkit-box-orient')).toBe('vertical');
    expect(declared(words?.body ?? '', 'overflow')).toBe('hidden');
  });

  test('in a window under 740 px tall, the test in the explainer shows two lines, so that the card keeps its name in sight', () => {
    const { steps } = stylesheetSteps('./PiecesPanel.css', import.meta.url);
    const short = steps.find(({ query }) => query === '(max-height: 740px)');
    expect(short?.rules.map(({ selector }) => selector)).toEqual([
      '.piece-explainer .pieces-test-words',
    ]);
    expect(declared(short?.rules[0].body ?? '', '-webkit-line-clamp')).toBe('2');
    expect(declared(short?.rules[0].body ?? '', 'line-clamp')).toBe('2');
  });

  test('the panel draws no panel of its own: the stage draws it', () => {
    // Every rule for the panel's own box, in whatever state: the one it has takes its focus ring
    // off.
    const root = RULES.filter(({ selector }) => /^\.pieces-panel(?![\w-])/.test(selector));
    // Its focus ring taken off, and how it lays out what it holds.
    expect(root.map(({ selector }) => selector)).toEqual(['.pieces-panel:focus', '.pieces-panel']);
    for (const { body } of root) {
      for (const property of ['background', 'border', 'box-shadow', 'backdrop-filter', 'padding']) {
        expect(declared(body, property), property).toBeUndefined();
      }
    }
  });

  // A rule by its selector, as written.
  const rule = (selector: string) => RULES.find((each) => each.selector === selector)?.body ?? '';

  test('the explainer keeps to what the panel has left for it: its text scrolls inside it, behind its foot', () => {
    // The stage's left panel, while it holds the pieces, is a column no taller than the stage
    // allows (StageLayout.css, .stage-left), and so is the pieces panel in it.
    expect(declared(rule(".stage-left[data-panel='pieces']"), 'display')).toBe('flex');
    expect(declared(rule(".stage-left[data-panel='pieces']"), 'flex-direction')).toBe('column');
    expect(declared(rule('.pieces-panel'), 'display')).toBe('flex');
    expect(declared(rule('.pieces-panel'), 'flex-direction')).toBe('column');
    expect(declared(rule('.pieces-panel'), 'min-height')).toBe('0');
    // What is over the explainer keeps its height; the explainer gives way, down to a least
    // height, and scrolls inside itself.
    expect(declared(rule('.pieces-main'), 'flex')).toBe('none');
    const card = rule('.piece-explainer');
    expect(declared(card, 'flex')).toBe('0 1 auto');
    expect(declared(card, 'min-height')).toMatch(/^\d+px$/);
    expect(declared(card, 'overflow-y')).toBe('auto');
    // Its foot, Test it and Run my code again, stays at the card's foot, on the card's own dark,
    // down to its edge: the text scrolls behind it.
    const foot = rule('.piece-explainer-foot');
    expect(declared(foot, 'position')).toBe('sticky');
    expect(declared(card, 'padding')).toBe('12px 14px');
    expect(declared(foot, 'bottom')).toBe('-12px');
    expect(declared(foot, 'margin')).toBe('0 -14px -12px');
    expect(declared(foot, 'padding')).toBe('10px 14px 12px');
    // Clear at its top, where a line of the text goes under it, then the card's own dark.
    expect(declared(card, 'background')).toBe('#111111');
    expect(declared(foot, 'background')).toBe(
      'linear-gradient(to bottom, rgba(17, 17, 17, 0), #111111 10px)',
    );
    // Always: nothing in the stylesheet lets it go with the text, as an open fold in it once did.
    // The fold is in the text now.
    const footRules = RULES.filter(({ selector }) => selector.includes('.piece-explainer-foot'));
    for (const { selector, body } of footRules) {
      expect(declared(body, 'position') ?? 'sticky', selector).toBe('sticky');
    }
  });

  test('a name on two lines is whole, and the way home makes room for the row it makes taller', () => {
    // A name is never cut: it is a box of its own, on as many lines as it needs, with nothing
    // that cuts a line short or hides one.
    const name = rule('.piece-row-name');
    expect(declared(name, 'display')).toBe('block');
    for (const selector of ['.piece-row-name', '.piece-row-text', '.piece-row']) {
      const body = rule(selector);
      for (const cutting of ['overflow', 'text-overflow', 'white-space', '-webkit-line-clamp']) {
        expect(declared(body, cutting), `${selector} ${cutting}`).toBeUndefined();
      }
      expect(declared(body, 'height'), selector).toBeUndefined();
    }
    // A row that is in sets its name's lines closer, at 1.1: two lines of 16 px are 35.2 px,
    // and the row 5.2 px over its 40.
    const done = rule(".piece-row[data-state='done']");
    expect(declared(done, 'min-height')).toBe('40px');
    expect([declared(done, 'padding-top'), declared(done, 'padding-bottom')]).toEqual([
      '4px',
      '4px',
    ]);
    const doneName = rule(".piece-row[data-state='done'] .piece-row-name");
    expect(declared(doneName, 'font-size')).toBe('16px');
    expect(declared(doneName, 'line-height')).toBe('1.1');
    // With every piece in, the way home stands as a row does, 6 px under the rows or the hosts
    // let in, where it stood 12 px under them: its own margin is none there, and theirs is
    // the 6 px every row ends with. So the explainer under it loses nothing to such a row.
    expect(declared(rule('.piece-row'), 'margin')).toBe('0 0 6px');
    expect(declared(rule('.revoke-list-item'), 'margin')).toBe('0 0 6px');
    expect(declared(rule('.pieces-home'), 'margin-top')).toBe('12px');
    expect(
      declared(rule('.pieces-main > :is(.pieces-rows, .revoke-list) + .pieces-home'), 'margin-top'),
    ).toBe('0');
  });

  test("the explainer's foot holds its test and Run my code again; its text holds the rest, the real thing last", () => {
    render(panel(shell(3), 'tools'));
    const region = explainer('Tool rules');
    const foot = region.querySelector('.piece-explainer-foot')!;
    expect(region.lastElementChild).toBe(foot);
    expect(foot).toContainElement(button(`Test it: "${WEATHER}"`));
    expect(foot).toContainElement(button('Run my code again'));
    // The real thing, its fold and its Expand, is the last of the text, over the foot: opened,
    // it goes with the text, and the foot stays in sight.
    const real = region.querySelector('details')!;
    expect(foot).not.toContainElement(real);
    expect(foot.previousElementSibling).toContainElement(real);
    expect(foot.previousElementSibling).toContainElement(
      within(region).getByRole('button', { name: 'Expand the real thing behind it' }),
    );
    const watch = region.querySelector<HTMLElement>('.piece-explainer-watch')!;
    expect(watch.compareDocumentPosition(real) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(foot).not.toContainElement(watch);
    expect(foot).not.toContainElement(within(region).getByRole('button', { name: 'Close' }));
  });

  // A piece that is in always has its code to run again: only one that is not in yet, picked in
  // the room, can have neither.
  test('an explainer with neither a test nor code to run again has no foot', () => {
    render(panel(shell(2, {}, { artifacts: {} }), 'tools'));
    expect(
      explainer('Tool rules').querySelector('.piece-explainer-foot'),
    ).toBeNull();
  });

  test('a button with the focus shows it, and one that waits says so', () => {
    const focus = RULES.filter(({ selector }) => selector.includes(':focus-visible'));
    const ringed = focus.map(({ selector }) => selector).join(', ');
    for (const part of [
      '.piece-row',
      '.pieces-test',
      '.pieces-home',
      '.revoke-list-button',
      '.piece-explainer-close',
      '.block-rail-real-title',
    ]) {
      expect(ringed, part).toContain(part);
    }
    for (const { body } of focus) expect(declared(body, 'outline')).toMatch(/^\d+px solid /);
    expect(RULES.some(({ selector }) => selector.includes("[aria-disabled='true']"))).toBe(true);
  });
});
