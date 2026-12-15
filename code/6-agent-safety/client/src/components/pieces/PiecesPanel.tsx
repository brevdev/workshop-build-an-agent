import {
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useEffectEvent,
  useId,
  useRef,
} from 'react';
import { focusLost, topLayer } from '../../a11y/layers';
import {
  PIECES,
  type ConfigResponse,
  type ContentResponse,
  type PieceName,
  type SessionView,
} from '../../api/types';
import { pieceName } from '../../content/pieces';
import { testAskFor, testedHere } from '../../state/outcomes';
import { useAsk } from '../chat/useAsk';
import { useShortStage } from '../chat/useShortStage';
import { useAddPiece, useTakeHome } from './pieceActions';
import { PieceExplainer } from './PieceExplainer';
import { PieceRow } from './PieceRow';
import { answering, builtByReference, explainedBuild, piecesIn, rowState } from './pieceState';
import { RevokeList } from './RevokeList';
import { RunAgain } from './RunAgain';
import { TestIt } from './TestIt';
import './PiecesPanel.css';

// What else on the stage closes on an Escape pressed anywhere, and has it before the explainer
// does: the reject reasons of the card at the door, while they are open (RejectReasons), and the
// chat while it is read large (LiveChat, whose Expand says so). One Escape closes one thing.
const TAKES_ESCAPE = '.reject-reasons, .live-chat-expand[aria-expanded="true"]';

export type PiecesPanelProps = {
  view: SessionView;
  config: ConfigResponse;
  content: ContentResponse;
  // The piece whose explainer is open, or null for none, and the way to open another's or close
  // it. The stage holds it: a piece picked by one of its objects in the room opens here too.
  selected: PieceName | null;
  onSelect: (piece: PieceName | null) => void;
};

// The stage's left panel from the moment the sandbox is asked for: the five pieces of the shell,
// one at a time, in the other branch's look (its stepsPanel). The stage draws the panel round it
// (StageLayout.css, .stage-left), which scrolls on a short screen.
//
// Under "OpenShell, one piece at a time", a row for each piece: in, being added, failed, the
// next to add, a green button, or locked. Everything a row says is read from the view, never
// from a press the panel saw (pieceState.ts): a reload, or a second tab, while a piece goes on
// shows it being added, and settles as the event says. The sandbox is the seal, which this panel
// asks for while the session is at the build; the other four are added to the running sandbox,
// and wait until the session runs. What a press does, and when a row or Take it home takes one,
// is pieceActions.ts's, which the technical dock's step chips stand on too.
//
// Under the rows: the hosts the visitor let in at the door, each with its Revoke; that the last
// piece was not added, when it was not, or that its code run again failed, with what to do, and
// why, in the lab's own words, all of them; Test it, the ask that shows what the latest piece
// changed, which a press plays on the agent in the sandbox as a card of the chat's, and which
// steps on through the piece's asks as each is tried (testAskFor); with every piece in, the
// way on to the take-home; and last the explainer of the piece selected, which opens by itself
// on each piece as it goes in, from a press on the row of a piece that is in, and from the room.
// × closes it, and so does Escape, from the panel, from the room, or from the page where the
// focus fell, but not from the chat, nor under a modal layer, nor an Escape that closes
// something else: the reject reasons at the door, or the chat read large.
//
// Test it is drawn once, in one of two places. While the explainer on show is that of the piece
// it tests, the latest in, it stands in that explainer, as its one action, under what to watch
// for: where the visitor is reading. With the explainer closed, or on an earlier piece, it stands
// under the rows. As the explainer closes over it, the focus it holds goes to the piece's row,
// as the focus on the explainer's × and fold does.
//
// One thing in the panel is lit, filled green and glowing: what the stage's hint says to do.
// While the latest piece's test is still to try ("Test it in the chat."), that is Test it, and
// the next piece's row is the quiet one, outlined, though it takes a press all the same; with
// every piece in, Take it home is the quiet one. Once each of the piece's asks was tried, or
// where the piece has no test to offer, the next row is the lit one, or Take it home, and Test it
// is its outline again.
//
// On a stage under 1000 px tall (useShortStage), which is most windows', an open explainer has
// the room the rows can give it: every other piece's row is one line, its drawing, its name and
// its tick, arrow or padlock (PieceRow's `compact`), and the explainer is as tall as its text,
// which the panel scrolls, its foot with Test it and Run my code again held in sight at the
// panel's foot (PiecesPanel.css). Closed, every row is whole again.
//
// The row that adds a piece now, and Test it, can be picked up and carried onto the room, where
// each does what its press does (PieceRow, TestIt; dnd/carry.ts).
export function PiecesPanel({ view, config, selected, onSelect }: PiecesPanelProps): ReactNode {
  const id = useId();
  const headingId = `${id}-heading`;
  const explainerId = `${id}-explainer`;
  const rowId = (piece: PieceName) => `${id}-row-${piece}`;
  const panel = useRef<HTMLDivElement>(null);
  // The one piece whose row takes a press for now, or none: the next, or the one to try again,
  // unless the agent is answering or a press made here is still on its way; and the press.
  const adding = useAddPiece(view);
  // The way Test it asks the agent in the sandbox: one ask at a time, whichever control of the
  // stage sent the one on its way.
  const asking = useAsk(view, 'shell');
  // The take-home, once every piece is in: whether it takes a press, and the press.
  const home = useTakeHome(view);
  // Whether the rows give an open explainer their room.
  const compact = useShortStage() && selected !== null;

  const pieces = piecesIn(view);
  const rows = PIECES.map((piece) => ({ piece, state: rowState(view, piece) }));
  // Each piece by its name, as its row says it.
  const nameOf = (piece: PieceName) => pieceName(piece);
  const applying = rows.some(({ state }) => state.kind === 'applying');
  const failed = rows.find(({ state }) => state.kind === 'failed');
  // Why the piece the lab tried last failed, in its own words (PieceView.error), and what that
  // means for the room: the piece whose row offers to try again was not added; one that is in,
  // whose code ran again and failed, left what was in as it was. The piece's name leads, with a
  // colon: the names are names ("Tool rules", "You at the door"), not a sentence's subject.
  const tried = view.sandbox.piece;
  const why =
    failed !== undefined
      ? {
          name: nameOf(failed.piece),
          head: `${nameOf(failed.piece)}: not added. Try again.`,
          error: tried?.name === failed.piece ? tried.error : null,
        }
      : tried?.status === 'failed' && pieces.includes(tried.name)
        ? {
            name: nameOf(tried.name),
            head: `Running the code for ${nameOf(tried.name)} again failed. What was in is still in.`,
            error: tried.error,
          }
        : null;
  // The agent in the sandbox is answering: it takes one ask at a time.
  const busy = answering(view);
  // The agent is in its sandbox, to be asked: not yet while the sandbox is made, and no more
  // once the take-home has the session, as its screen slides in over this one.
  const running = view.phase === 'act2.run';

  // Whether the explainer on show holds the focus, on its × or its fold: what goes with it as
  // the explainer does, unless it is handed on first.
  const explainerHasFocus = () =>
    panel.current?.querySelector('.piece-explainer')?.contains(document.activeElement) ?? false;

  // The explainer opens on a piece as it goes in: on the latest piece of a view that holds more
  // of them than the one before. A panel that finds pieces in as it comes, after a reload or as
  // the technical dock gives its place back, opens nothing. The explainer that gives way to it
  // hands the focus it held to the row of the piece that went in.
  const count = pieces.length;
  const latest = pieces.at(-1) ?? null;
  const counted = useRef(count);
  const open = useEffectEvent((piece: PieceName) => {
    const held = piece !== selected && explainerHasFocus();
    onSelect(piece);
    if (held) document.getElementById(rowId(piece))?.focus();
  });
  useEffect(() => {
    if (count > counted.current && latest !== null) open(latest);
    counted.current = count;
  }, [count, latest]);

  // Close the explainer. The focus it held goes back to its piece's row, or to the panel where
  // that row takes none.
  const close = () => {
    if (selected === null) return;
    const held = explainerHasFocus();
    const row = document.getElementById(rowId(selected));
    onSelect(null);
    if (held) (row ?? panel.current)?.focus();
  };

  // Whether anything is in the hand, carried onto the room by the stage's drag and drop: never,
  // as the demo's drag and drop is not in this client.
  const carrying = false;

  // Escape in the panel closes the explainer, and goes no further: not to whatever else on the
  // page closes on an Escape anywhere. With no explainer open it is the page's. Under a modal
  // layer, such as the real thing read large from the explainer (RealThingLarge), it is that
  // layer's.
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape' || selected === null || topLayer() !== null) return;
    // While a row or Test it is in the hand, Escape puts it back, and closes nothing.
    if (carrying) return;
    event.stopPropagation();
    close();
  };

  // Escape with the focus out of the panel, where its own handler does not hear it: in the room,
  // where a press on a piece's object opened the explainer, or fallen to the page. Not with the
  // focus elsewhere, as in the chat, whose Escape is its own; nor an Escape that something else
  // on the stage takes from anywhere (TAKES_ESCAPE), whichever of the two hears it first: the
  // card at the door stands in the room, and its reasons close on it. Nor while anything is in
  // the hand: that Escape puts it back.
  const closeFromOutside = useEffectEvent(() => {
    if (!carrying) close();
  });
  const isOpen = selected !== null;
  useEffect(() => {
    if (!isOpen) return;
    const onEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || topLayer() !== null) return;
      if (document.querySelector(TAKES_ESCAPE) !== null) return;
      const inTheRoom = document.activeElement?.closest('.stage-room') != null;
      if (focusLost() || inTheRoom) closeFromOutside();
    };
    window.addEventListener('keydown', onEscape);
    return () => window.removeEventListener('keydown', onEscape);
  }, [isOpen]);

  // The ask that shows what the latest piece changed, once a piece is in and none is going on:
  // the first of the piece's asks not yet tried here, and the last of them once each was, as
  // the card of it that the session offers the agent in the sandbox, with the words it sends.
  const testId = testAskFor(view);
  const ask = view.cards.find((card) => card.id === testId && card.prompt);
  const testable = running && count > 0 && !applying && ask !== undefined;
  // It waits for the agent's answer, for an ask on its way from here or from the chat, for the
  // words of a request on its way to the door (useAsk), and while the sandbox loads a decision
  // made at the door: that decision's word to the agent would cancel a run begun meanwhile.
  const testWaits = busy || asking.out || view.sandbox.step === 'reloading';
  // Whether the latest piece's test is still to try: the rule the stage's hint says "Test it
  // in the chat." by (testedHere; content/stageCopy.ts), and the chat lights its ask by.
  const toTest = testable && !testedHere(view);
  const testIt = testable ? (
    <TestIt
      ask={ask}
      lit={toTest}
      waits={testWaits}
      onTest={() => void asking.send({ card: ask.id })}
    />
  ) : null;
  // It stands in the explainer of the piece it tests, while that explainer is on show.
  const inExplainer = testIt !== null && selected !== null && selected === latest;

  return (
    // It takes the focus itself (tabIndex -1), so that a press on its words keeps the focus in
    // it, where Escape reaches it, and is where the focus of a Revoke that went rests
    // (data-focus-rest).
    <div ref={panel} className="pieces-panel" tabIndex={-1} data-focus-rest onKeyDown={onKeyDown}>
      {/* Everything over the explainer keeps its height; the explainer has what is left. */}
      <div className="pieces-main">
        <h2 id={headingId} className="pieces-kicker">
          OpenShell, one piece at a time
        </h2>
        <ol className="pieces-rows" aria-labelledby={headingId}>
          {rows.map(({ piece, state }) => (
            <li key={piece}>
              <PieceRow
                piece={piece}
                name={nameOf(piece)}
                state={state}
                id={rowId(piece)}
                // Its turn to press, with no press made here still on its way to the web app.
                pressable={piece === adding.pressable}
                quiet={toTest}
                whose={view.sandbox.whose[piece] ?? null}
                open={selected === piece}
                explainerId={explainerId}
                compact={compact && selected !== piece}
                onAdd={() => adding.add(piece)}
                onExplain={() => (selected === piece ? close() : onSelect(piece))}
              />
            </li>
          ))}
        </ol>
        <RevokeList view={view} config={config} />
        {why !== null && (
          // Why, in the lab's own words, all of them, as OpenShell or room.py gave them.
          <div className="pieces-why" role="alert">
            <p>{why.head}</p>
            {why.error !== null && (
              // It scrolls past its height: a box that scrolls is reached with the keyboard too.
              <pre className="pieces-error" tabIndex={0} aria-label={`Why ${why.name} failed`}>
                {why.error}
              </pre>
            )}
          </div>
        )}
        {!inExplainer && testIt}
        {count === PIECES.length && (
          <button
            type="button"
            className="pieces-home"
            data-quiet={toTest || undefined}
            aria-disabled={!home.ready || undefined}
            onClick={home.take}
          >
            Take it home →
          </button>
        )}
      </div>
      {selected !== null && (
        <PieceExplainer
          // Each piece's opens afresh: at its head, its fold closed.
          key={selected}
          id={explainerId}
          piece={selected}
          name={nameOf(selected)}
          build={explainedBuild(view, config)}
          artifacts={view.artifacts}
          compact={compact}
          action={inExplainer ? testIt : null}
          again={pieces.includes(selected) ? <RunAgain piece={selected} view={view} /> : null}
          built={builtByReference(view, selected)}
          onClose={close}
        />
      )}
    </div>
  );
}
