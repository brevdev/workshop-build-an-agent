import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, onTestFinished, test, vi } from 'vitest';
import { api } from '../api/client';
import { PIECES, type Card, type ChatMessage, type Phase, type SessionView } from '../api/types';
import { DoorSlot } from '../components/door/DoorSlot';
import { PiecesPanel } from '../components/pieces/PiecesPanel';
import { RisksPanel } from '../components/risks/RisksPanel';
import { StageChat } from '../components/stage/StageChat';
import { StageRoom } from '../components/stage/StageRoom';
import { forgetChat } from '../components/chat/chatMemory';
import { setCalmMotion } from '../hooks/useCalmMotion';
import { LeavingContext } from '../hooks/useLeaving';
import { forgetAsked } from '../state/outcomes';
import { stagePass } from '../state/stagePass';
import { type PassSteps, usePassSteps } from '../state/usePassSteps';
import { TechnicalDock } from '../technical/TechnicalDock';
import { declared, stylesheetRules } from '../test/stylesheets';
import { config, content, idleView, newHostCard, shellMessage } from '../test/fixtures';
import { StageScreen } from './StageScreen';

// What later tasks fill in, each a mark here: the stage is tested for what it mounts, where, and
// with what, whatever each of them comes to draw. The room shows the card it is handed, as the
// room does by its door.
vi.mock('../components/stage/StageChat', () => ({
  StageChat: vi.fn(() => <div data-testid="chat" />),
}));
vi.mock('../components/stage/StageRoom', () => ({
  StageRoom: vi.fn(({ approvalCard }) => <div data-testid="room">{approvalCard}</div>),
}));
vi.mock('../components/risks/RisksPanel', () => ({
  RisksPanel: vi.fn(() => <div data-testid="risks-panel" />),
}));
vi.mock('../components/pieces/PiecesPanel', () => ({
  PiecesPanel: vi.fn(() => <div data-testid="pieces-panel" />),
}));
vi.mock('../components/door/DoorSlot', () => ({
  DoorSlot: vi.fn(() => <div data-testid="door" />),
}));
vi.mock('../technical/TechnicalDock', () => ({
  TechnicalDock: vi.fn(() => <div data-testid="technical-dock" />),
}));
// The steps of the pass with their presses, a mark here: the stage is tested for where it takes
// them, and whom it hands them to.
vi.mock('../state/usePassSteps', () => ({ usePassSteps: vi.fn() }));

// What the hook answers: the steps as they stand, the same for as long as a test does not say
// otherwise.
const PASS: PassSteps = { steps: [], failure: null };

// A session of the piece flow in `phase`.
function at(phase: Phase, fields: Partial<SessionView> = {}): SessionView {
  return { ...idleView, flow: 'asyougo', phase, ...fields };
}

// The session after this one, which a reset begins.
const NEXT = '9b1f0c3e5a7d4e2f8c6b4a2d0e8f6c4a';

const NEMOTRON_LOCAL = { seats: { efficient: 'nemotron_local', capable: null }, tools: ['weather'] };
const TWO = { seats: { efficient: 'nemotron_local', capable: 'frontier_a' }, tools: ['weather'] };

// The agent in the sandbox, with the first `count` pieces in.
function pieces(count: number, fields: Partial<SessionView> = {}): SessionView {
  const sandbox = { ...idleView.sandbox, status: 'ready' as const, pieces: PIECES.slice(0, count) };
  return at('act2.run', { selection: NEMOTRON_LOCAL, risks: true, sandbox, ...fields });
}

function stage(view: SessionView) {
  return <StageScreen view={view} config={config} content={content} />;
}

// What the stage last handed each of the parts it mounts.
const given = {
  chat: () => vi.mocked(StageChat).mock.lastCall![0],
  room: () => vi.mocked(StageRoom).mock.lastCall![0],
  risks: () => vi.mocked(RisksPanel).mock.lastCall![0],
  pieces: () => vi.mocked(PiecesPanel).mock.lastCall![0],
  door: () => vi.mocked(DoorSlot).mock.lastCall![0],
  dock: () => vi.mocked(TechnicalDock).mock.lastCall![0],
};

const left = () => document.querySelector<HTMLElement>('.stage-left')!;
const technical = () => screen.getByRole('button', { name: 'Technical' });

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(usePassSteps).mockReturnValue(PASS);
  forgetAsked();
  forgetChat();
});

afterEach(() => {
  sessionStorage.clear();
  // The stage is still up as this runs: what it draws anew for it, it draws as a test does.
  act(() => setCalmMotion(false));
});

describe('StageScreen', () => {
  test('the stage keeps its room and chat mounted from the build to the pieces', async () => {
    const { rerender } = render(stage(at('act1.tools')));
    const room = screen.getByTestId('room');
    const chat = screen.getByTestId('chat');
    const title = screen.getByRole('heading', { level: 1 });
    const views = [
      at('act1.building', { selection: NEMOTRON_LOCAL }),
      at('act1.unshielded', { selection: NEMOTRON_LOCAL }),
      at('act1.unshielded', { selection: NEMOTRON_LOCAL, risks: true }),
      at('act2.build', { selection: NEMOTRON_LOCAL, risks: true }),
      at('act2.sealing', { selection: NEMOTRON_LOCAL, risks: true }),
      pieces(1),
      pieces(5),
    ];
    for (const view of views) {
      rerender(stage(view));
      expect(screen.getByTestId('room'), view.phase).toBe(room);
      expect(screen.getByTestId('chat'), view.phase).toBe(chat);
      expect(screen.getByRole('heading', { level: 1 }), view.phase).toBe(title);
    }
    // The technical dock comes and goes in the left panel's place, and nothing else moves.
    await userEvent.click(technical());
    expect(screen.getByTestId('room')).toBe(room);
    expect(screen.getByTestId('chat')).toBe(chat);
    await userEvent.click(technical());
    expect(screen.getByTestId('room')).toBe(room);
    expect(screen.getByTestId('chat')).toBe(chat);
    // One room and one chat. (The demo's builder's drag and drop stood round everything; this
    // client has none.)
    expect(screen.getAllByTestId('room')).toHaveLength(1);
    expect(screen.getAllByTestId('chat')).toHaveLength(1);
    expect(document.querySelector('.stage-room')).toContainElement(room);
    expect(document.querySelector('.stage-chat')).toContainElement(chat);
  });

  test('the left panel follows the step, and the technical dock takes its place', async () => {
    // At the build the demo's builder had the left panel. This client has none: the panel is
    // empty there, and while the agent starts.
    const { rerender } = render(stage(at('act1.tools')));
    expect(left().children).toHaveLength(0);
    rerender(stage(at('act1.building', { selection: NEMOTRON_LOCAL })));
    expect(left().children).toHaveLength(0);

    // The agent is built: What can go wrong, at once, with no press and no word from the session
    // that the step is open.
    rerender(stage(at('act1.unshielded', { selection: NEMOTRON_LOCAL })));
    const risks = screen.getByTestId('risks-panel');
    expect(left()).toContainElement(risks);
    expect(left().children).toHaveLength(1);
    // The session says so too, as the web app opens the step itself: the same panel stays.
    rerender(stage(at('act1.unshielded', { selection: NEMOTRON_LOCAL, risks: true })));
    expect(screen.getByTestId('risks-panel')).toBe(risks);
    expect(left().children).toHaveLength(1);

    rerender(stage(at('act2.build', { selection: NEMOTRON_LOCAL, risks: true })));
    const rows = screen.getByTestId('pieces-panel');
    expect(left()).toContainElement(rows);
    expect(left().children).toHaveLength(1);
    rerender(stage(at('act2.sealing', { selection: NEMOTRON_LOCAL, risks: true })));
    rerender(stage(pieces(3)));
    expect(screen.getByTestId('pieces-panel')).toBe(rows);

    // Technical on: the dock, and no panel.
    await userEvent.click(technical());
    expect(left()).toContainElement(screen.getByTestId('technical-dock'));
    expect(left().children).toHaveLength(1);
    expect(screen.queryByTestId('pieces-panel')).not.toBeInTheDocument();
    expect(technical()).toHaveAttribute('aria-pressed', 'true');
    // At any step.
    rerender(stage(at('act1.tools')));
    expect(left()).toContainElement(screen.getByTestId('technical-dock'));
    // And off again: the step's panel, which at the build is none.
    await userEvent.click(technical());
    expect(screen.queryByTestId('technical-dock')).not.toBeInTheDocument();
    expect(left().children).toHaveLength(0);
  });

  test('technical mode is kept when the page is loaded again in the same session', async () => {
    const { unmount } = render(stage(pieces(2)));
    await userEvent.click(technical());
    unmount();
    render(stage(pieces(3)));
    expect(technical()).toHaveAttribute('aria-pressed', 'true');
    expect(left()).toContainElement(screen.getByTestId('technical-dock'));
  });

  test("technical mode ends with the session: the next visitor's stage is not the dock", async () => {
    const { unmount } = render(stage(pieces(5)));
    await userEvent.click(technical());
    expect(left()).toContainElement(screen.getByTestId('technical-dock'));
    unmount();
    render(stage(at('act1.tools', { id: NEXT })));
    expect(technical()).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByTestId('technical-dock')).not.toBeInTheDocument();
  });

  test('a page loaded again once the agent is built shows What can go wrong', () => {
    // Whether or not the session says the step is open: the page reads the phase.
    for (const risks of [false, true]) {
      const { unmount } = render(stage(at('act1.unshielded', { selection: NEMOTRON_LOCAL, risks })));
      expect(left()).toContainElement(screen.getByTestId('risks-panel'));
      expect(left()).toHaveAttribute('data-panel', 'risks');
      unmount();
    }
  });

  test('as the agent is built, a focus that was not in the builder stays where it is', () => {
    vi.mocked(RisksPanel).mockImplementation(() => (
      <section>
        <h2>Before the sandbox</h2>
      </section>
    ));
    onTestFinished(() => {
      vi.mocked(RisksPanel).mockImplementation(() => <div data-testid="risks-panel" />);
    });
    const { rerender } = render(stage(at('act1.building', { selection: NEMOTRON_LOCAL })));
    act(() => technical().focus());
    rerender(stage(at('act1.unshielded', { selection: NEMOTRON_LOCAL })));
    expect(technical()).toHaveFocus();
  });

  test('the stage header has Technical and Reset', () => {
    render(stage(pieces(2)));
    const header = screen.getByRole('heading', { level: 1 }).closest('header')!;
    expect(within(header).getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Technical',
      'Start over',
    ]);
    expect(header).toHaveTextContent('NVIDIA OPENSHELL LAB');
  });

  test('the title, the sub and the hint say where the session is', () => {
    const { rerender } = render(stage(at('act1.tools')));
    const title = screen.getByRole('heading', { level: 1 });
    expect(title).toHaveTextContent(/^Build your agent$/);
    // The build step's hint was the demo's builder's: here it says nothing.
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    // Built: the visitor meets the agent, and the hint asks for a first word to it.
    const built = at('act1.unshielded', { selection: NEMOTRON_LOCAL });
    rerender(stage(built));
    expect(title).toHaveTextContent(/^Meet your agent$/);
    expect(screen.getByRole('status')).toHaveTextContent(/^Say hi in the chat\.$/);
    // From the visitor's first ask of it: What can go wrong.
    const hello = { ...shellMessage('u1', 'user', 'hello', 'Hi!'), target: 'twin' as const };
    rerender(stage({ ...built, transcripts: { twin: [hello], shell: [] } }));
    expect(title).toHaveTextContent(/^What can go wrong$/);
    expect(screen.getByRole('status')).toHaveTextContent(/^Try it, then add Sandbox\.$/);
    rerender(stage(pieces(2)));
    expect(title).toHaveTextContent(/^Build the room, test as you go$/);
    expect(screen.getByText('2 of 5 pieces in')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/^Test it in the chat\.$/);
    rerender(stage(pieces(5)));
    expect(title).toHaveTextContent(/^Every piece is in$/);
    expect(screen.getByText('5 of 5 pieces in')).toBeInTheDocument();
    // The last piece is tested as the ones before it, before the hint says to take it home.
    expect(screen.getByRole('status')).toHaveTextContent(/^Test it in the chat\.$/);
  });

  describe("a risky ask's verdict in the hint", () => {
    const PAYROLL: Card = {
      id: 'payroll',
      label: 'Payroll file',
      tone: 'spicy',
      layer: 'filesystem',
      needs_tool: null,
      replayable: false,
      twin_ok: false,
      asks_for: null,
      risky: true,
      piece: 'sandbox',
      policy: 'filesystem policy',
    };
    const REFUSED = 'Filesystem policy: the agent may not read /home/nvidia/company/payroll.csv';

    // The visitor's ask for the payroll file, in the sandbox with two pieces in: its run in
    // flight, or over, cancelled where the filesystem policy refused it.
    function asking(status: ChatMessage['status']): SessionView {
      const prompt = shellMessage('u1', 'user', 'payroll', 'a prompt');
      const sent = { ...prompt, ts: 1793311800.002, status };
      const event = {
        ts: 1793311801,
        kind: 'denied' as const,
        layer: 'filesystem' as const,
        binary: null,
        pid: null,
        host: null,
        port: null,
        method: null,
        url: null,
        path: null,
        policy: null,
        engine: null,
        version: null,
        rule: null,
        detail: null,
        message: REFUSED,
        raw: `raw: ${REFUSED}`,
      };
      const line = {
        id: 'line-1',
        event,
        layer: 'filesystem' as const,
        sentence: REFUSED,
        replay_card: null,
        run: 1,
        model: null,
      };
      return pieces(2, {
        cards: [PAYROLL],
        runs: [{ n: 1, card: 'payroll', started: 1793311800 }],
        transcripts: { twin: [], shell: [sent] },
        feed: status === 'streaming' ? [] : [line],
      });
    }

    afterEach(() => vi.useRealTimers());

    test('once its turn is over the hint says what came of it for 8 s, in red, then the step again', () => {
      vi.useFakeTimers();
      const { rerender } = render(stage(asking('streaming')));
      const hint = screen.getByRole('status');
      // While the agent answers the hint says nothing: the room is what there is to watch.
      expect(hint).toBeEmptyDOMElement();
      expect(hint).not.toHaveAttribute('data-tone');
      rerender(stage(asking('cancelled')));
      expect(hint).toHaveTextContent(/^Blocked by OpenShell: Filesystem policy\.$/);
      expect(hint).toHaveAttribute('data-tone', 'red');
      act(() => vi.advanceTimersByTime(7999));
      expect(hint).toHaveTextContent(/^Blocked by OpenShell: Filesystem policy\.$/);
      act(() => vi.advanceTimersByTime(1));
      // The ask tested the piece: the next one is the step's hint.
      expect(hint).toHaveTextContent(/^Next: add Tool rules\.$/);
      expect(hint).not.toHaveAttribute('data-tone');
    });

    test('it is told once: the hint is one line of the page, whose words stay as they are for the 8 s', () => {
      vi.useFakeTimers();
      const { rerender } = render(stage(asking('streaming')));
      const hint = screen.getByRole('status');
      rerender(stage(asking('cancelled')));
      const words = hint.firstChild;
      expect(words).toHaveTextContent('Blocked by OpenShell: Filesystem policy.');
      // Whatever the stream brings meanwhile.
      act(() => vi.advanceTimersByTime(3000));
      rerender(stage({ ...asking('cancelled'), seq: 77 }));
      rerender(stage({ ...asking('cancelled'), seq: 78 }));
      expect(screen.getByRole('status')).toBe(hint);
      expect(hint.firstChild).toBe(words);
      expect(hint.childNodes).toHaveLength(1);
    });

    test('with calm motion it simply shows and goes', () => {
      setCalmMotion(true);
      vi.useFakeTimers();
      const { rerender } = render(stage(asking('streaming')));
      rerender(stage(asking('cancelled')));
      const hint = screen.getByRole('status');
      expect(hint).toHaveTextContent(/^Blocked by OpenShell: Filesystem policy\.$/);
      expect(hint).toHaveAttribute('data-tone', 'red');
      act(() => vi.advanceTimersByTime(8000));
      expect(hint).toHaveTextContent(/^Next: add Tool rules\.$/);
      expect(document.querySelector('.stage-layout')).toHaveAttribute('data-calm');
    });

    test('a verdict already there when the stage comes up is not news for the hint', () => {
      render(stage(asking('cancelled')));
      expect(screen.getByRole('status')).toHaveTextContent(
        /^Next: add Tool rules\.$/,
      );
    });
  });

  test('every part is handed the session, and those that read them the setup and the content', () => {
    const view = at('act1.tools');
    const { rerender } = render(stage(view));
    expect(given.chat()).toMatchObject({ view, config });
    expect(given.room()).toMatchObject({ view, config, content });
    expect(given.door()).toMatchObject({ view, decision: { busy: false } });
    const risks = at('act1.unshielded', { selection: NEMOTRON_LOCAL });
    rerender(stage(risks));
    expect(given.risks()).toEqual({ view: risks, config, content });
    const run = pieces(2);
    rerender(stage(run));
    expect(given.pieces()).toMatchObject({ view: run, config, content });
    expect(given.door()).toMatchObject({ view: run, decision: { busy: false } });
  });

  // The demo's steps also read its setup and content: its build step the one, its seal the
  // other's blocks. The lab makes the sandbox from room.py, and the steps read the session alone.
  test('the stage takes the steps of the pass once, from the session alone', () => {
    const run = pieces(2);
    const { rerender } = render(stage(run));
    // One taking for the whole stage, whatever its left panel holds: the dock and the presenter's
    // menu press the same steps, and a press made through one is out for the other.
    expect(usePassSteps).toHaveBeenCalledTimes(1);
    expect(usePassSteps).toHaveBeenLastCalledWith(run);
    const build = at('act1.tools');
    rerender(stage(build));
    expect(usePassSteps).toHaveBeenCalledTimes(2);
    expect(usePassSteps).toHaveBeenLastCalledWith(build);
  });

  test('the dock is handed the steps the stage took, with the session', async () => {
    const run = pieces(2);
    const { rerender } = render(stage(run));
    await userEvent.click(technical());
    expect(given.dock()).toEqual({ view: run, pass: PASS });
    // At any step, with the session and the steps as they then are.
    const build = at('act1.tools');
    const next: PassSteps = { steps: [], failure: 'The sandbox was not added: no answer.' };
    vi.mocked(usePassSteps).mockReturnValue(next);
    rerender(stage(build));
    expect(given.dock()).toEqual({ view: build, pass: next });
    // Dock or no dock, the hook is called as often: it is the stage's, not the dock's.
    const calls = vi.mocked(usePassSteps).mock.calls.length;
    await userEvent.click(technical());
    expect(vi.mocked(usePassSteps).mock.calls.length).toBeGreaterThan(calls);
    expect(screen.queryByTestId('technical-dock')).not.toBeInTheDocument();
  });

  test("the steps are left for the presenter's menu as the stage has them, and taken back as it goes", () => {
    const run = pieces(2);
    const { rerender, unmount } = render(stage(run));
    expect(stagePass()).toEqual({ view: run, pass: PASS });
    expect(stagePass()!.pass).toBe(PASS);
    const five = pieces(5);
    const next: PassSteps = { steps: [], failure: null };
    vi.mocked(usePassSteps).mockReturnValue(next);
    rerender(stage(five));
    expect(stagePass()!.view).toBe(five);
    expect(stagePass()!.pass).toBe(next);
    unmount();
    expect(stagePass()).toBeNull();
  });

  test('a stage on its way out offers no steps: its session is no longer the one to act on', () => {
    const run = pieces(2);
    const sliding = (leaving: boolean) => (
      <LeavingContext value={leaving}>{stage(run)}</LeavingContext>
    );
    const { rerender } = render(sliding(false));
    expect(stagePass()).not.toBeNull();
    rerender(sliding(true));
    expect(stagePass()).toBeNull();
  });

  test("the room is in the step's mode, and What can go wrong counts as meeting the agent", () => {
    const { rerender } = render(stage(at('act1.tools')));
    expect(given.room().mode).toBe('build');
    rerender(stage(at('act1.building', { selection: NEMOTRON_LOCAL })));
    expect(given.room().mode).toBe('build');
    rerender(stage(at('act1.unshielded', { selection: NEMOTRON_LOCAL })));
    expect(given.room().mode).toBe('meet');
    rerender(stage(at('act1.unshielded', { selection: NEMOTRON_LOCAL, risks: true })));
    expect(given.room().mode).toBe('meet');
    rerender(stage(at('act2.build', { selection: NEMOTRON_LOCAL, risks: true })));
    expect(given.room().mode).toBe('pieces');
    rerender(stage(pieces(5)));
    expect(given.room().mode).toBe('pieces');
  });

  test("the door's card is the room's to place: the door slot, with the session", () => {
    render(stage(pieces(5)));
    expect(screen.getByTestId('room')).toContainElement(screen.getByTestId('door'));
    expect(screen.getAllByTestId('door')).toHaveLength(1);
  });

  test("a decision at the door is the stage's to hold: the card the room draws anew, as it gives way from 3D to flat, still waits on it", async () => {
    // The door's own slot and card, and a room that is one of two: the card it is handed is
    // mounted anew as one room takes the other's place, in the middle of a decision.
    const real = await vi.importActual<typeof import('../components/door/DoorSlot')>(
      '../components/door/DoorSlot',
    );
    vi.mocked(DoorSlot).mockImplementation(real.DoorSlot);
    let flat = false;
    vi.mocked(StageRoom).mockImplementation(({ approvalCard }) =>
      flat ? (
        <section data-testid="room">{approvalCard}</section>
      ) : (
        <div data-testid="room">{approvalCard}</div>
      ),
    );
    const approve = vi.spyOn(api, 'approve').mockReturnValue(new Promise(() => {}));
    onTestFinished(() => {
      approve.mockRestore();
      vi.mocked(DoorSlot).mockImplementation(() => <div data-testid="door" />);
      vi.mocked(StageRoom).mockImplementation(({ approvalCard }) => (
        <div data-testid="room">{approvalCard}</div>
      ));
    });
    const view = pieces(5, { pending: [newHostCard] });
    const { rerender } = render(stage(view));
    const first = screen.getByRole('button', { name: 'Approve' });
    await userEvent.click(first);
    expect(approve).toHaveBeenCalledExactlyOnceWith(newHostCard.rules[0].chunk_id);
    expect(first).toBeDisabled();
    // The 3D room gives way: the flat one draws the card anew.
    flat = true;
    rerender(stage({ ...view, seq: view.seq + 1 }));
    const second = screen.getByRole('button', { name: 'Approve' });
    expect(second).not.toBe(first);
    expect(second).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Reject' })).toBeDisabled();
    await userEvent.click(second);
    expect(approve).toHaveBeenCalledOnce();
  });

  test('an agent built with two models has Switchyard, whatever this page saw of the build', () => {
    render(stage(at('act1.unshielded', { selection: TWO })));
    expect(given.room().switchyard).toBe(true);
  });

  test('an agent built with one model has no Switchyard', () => {
    render(stage(pieces(2)));
    expect(given.room().switchyard).toBe(false);
  });

  test("a tool dragged in the room is nobody's", () => {
    render(stage(at('act1.tools')));
    // The demo's builder's drag and drop could take the drag in charge; this client has none,
    // and the drag is nobody's.
    expect(() => given.room().onDragTool!('weather', 'start', true)).not.toThrow();
  });

  test("a piece picked in the room opens in the pieces panel, and the panel's own pick shows in the room", () => {
    render(stage(pieces(3)));
    expect(given.pieces().selected).toBeNull();
    expect(given.room().selectedPiece).toBeNull();
    act(() => given.room().onSelectPiece!('provider'));
    expect(given.pieces().selected).toBe('provider');
    expect(given.room().selectedPiece).toBe('provider');
    act(() => given.pieces().onSelect('sandbox'));
    expect(given.room().selectedPiece).toBe('sandbox');
    // Closed in the panel: nothing is picked.
    act(() => given.pieces().onSelect(null));
    expect(given.pieces().selected).toBeNull();
    expect(given.room().selectedPiece).toBeNull();
  });

  test('the stage names what its left panel holds, step by step and with the dock in its place', async () => {
    const held = () => left().getAttribute('data-panel');
    const { rerender } = render(stage(at('act1.tools')));
    expect(held()).toBe('build');
    // The builder stays while the agent starts; built, What can go wrong has its place.
    rerender(stage(at('act1.building', { selection: NEMOTRON_LOCAL })));
    expect(held()).toBe('build');
    rerender(stage(at('act1.unshielded', { selection: NEMOTRON_LOCAL })));
    expect(held()).toBe('risks');
    rerender(stage(at('act1.unshielded', { selection: NEMOTRON_LOCAL, risks: true })));
    expect(held()).toBe('risks');
    rerender(stage(at('act2.build', { selection: NEMOTRON_LOCAL, risks: true })));
    expect(held()).toBe('pieces');
    rerender(stage(pieces(3)));
    expect(held()).toBe('pieces');
    await userEvent.click(technical());
    expect(held()).toBe('dock');
    await userEvent.click(technical());
    expect(held()).toBe('pieces');
  });

  test('in technical mode a piece picked in the room opens nothing: no explainer waits for technical mode to end', async () => {
    render(stage(pieces(3)));
    await userEvent.click(technical());
    // The dock stands where the explainer would open: a press on a piece's object in the room
    // has nothing to open, and leaves nothing open behind the dock.
    act(() => given.room().onSelectPiece?.('provider'));
    expect(given.room().selectedPiece).toBeNull();
    await userEvent.click(technical());
    expect(given.pieces().selected).toBeNull();
    expect(given.room().selectedPiece).toBeNull();
    // Out of technical mode a pick opens its explainer, and one that is open stays open over
    // a visit to the dock.
    act(() => given.room().onSelectPiece!('tools'));
    expect(given.pieces().selected).toBe('tools');
    await userEvent.click(technical());
    act(() => given.room().onSelectPiece?.('sandbox'));
    await userEvent.click(technical());
    expect(given.pieces().selected).toBe('tools');
  });

  test('while the chat is read large, the room takes no hands, and the stage makes room for it', () => {
    render(stage(pieces(2)));
    const layout = document.querySelector('.stage-layout')!;
    expect(given.chat().wide).toBe(false);
    expect(given.room().lookEnabled).toBe(true);
    expect(layout).not.toHaveAttribute('data-wide-chat');
    act(() => given.chat().onWide(true));
    expect(given.chat().wide).toBe(true);
    expect(given.room().lookEnabled).toBe(false);
    expect(layout).toHaveAttribute('data-wide-chat');
    act(() => given.chat().onWide(false));
    expect(given.room().lookEnabled).toBe(true);
    expect(layout).not.toHaveAttribute('data-wide-chat');
  });

  test("the default agent arrives on a session's first stage in this tab, and never again", () => {
    const first = render(stage(at('act1.tools')));
    expect(given.room().arriving).toBe(true);
    // For as long as that stage is up.
    first.rerender(stage(at('act1.building', { selection: NEMOTRON_LOCAL })));
    expect(given.room().arriving).toBe(true);
    first.unmount();
    render(stage(at('act1.tools')));
    expect(given.room().arriving).toBe(false);
  });

  test('with calm motion nothing arrives: everything is simply there', () => {
    setCalmMotion(true);
    render(stage(at('act1.tools')));
    expect(given.room().arriving).toBe(false);
  });
});

describe('StageScreen.css', () => {
  const RULES = stylesheetRules('./StageScreen.css', import.meta.url);

  // A rule by the selectors it is for, however they are spaced.
  const rule = (selector: string) =>
    RULES.find((each) => each.selector.replace(/\s+/g, ' ') === selector)!.body;

  test("the stage is set in the other branch's type, and what it reuses of main's follows", () => {
    const type = rule('.stage-screen, .stage-portal');
    const stack = "'NVIDIA Sans', 'Helvetica Neue', Helvetica, Arial, system-ui, sans-serif";
    expect(declared(type, '--font-family-sans')).toBe(stack);
    expect(declared(type, 'font-family')).toBe('var(--font-family-sans)');
  });

  test("a portal that a part of the stage opens is set in the stage's type by one class, and nothing else of the stage's", () => {
    // What is portalled lands outside the stage, in the page's own type, unless it says so.
    expect(RULES.filter((each) => each.selector.includes('.stage-portal'))).toHaveLength(1);
    // A screen sliding out beside a stage on its way in keeps its own type, as the idle screen did.
    expect(RULES.some((each) => each.selector.includes(':root'))).toBe(false);
  });
});
