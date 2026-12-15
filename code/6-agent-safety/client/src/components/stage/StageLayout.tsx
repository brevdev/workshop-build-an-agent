import {
  type CSSProperties,
  type JSX,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from 'react';
import type { SessionView } from '../../api/types';
import type { HintTone } from '../../content/stageCopy';
import { useCalmMotion } from '../../hooks/useCalmMotion';
import { useNotices } from '../../hooks/useNotices';
import { NoticeToasts } from '../NoticeToasts';
import { HintBar } from './HintBar';
import { StageHeader } from './StageHeader';
import { stageInsets, StageInsetsContext, stageShape } from './stageInsets';
import './StageLayout.css';

// What the stage's left panel holds, by name: the agent's builder, What can go wrong, the five
// pieces, or the technical dock in the place of any of them.
export type LeftPanel = 'build' | 'risks' | 'pieces' | 'dock';

type StageLayoutProps = {
  view: SessionView;
  title: string;
  sub: string;
  // What the left panel holds, by name: as it changes, the focus that fell from the panel
  // that went goes to the one that came.
  panel: LeftPanel;
  // What the left panel holds, the chat, and the room behind them both.
  left: ReactNode;
  chat: ReactNode;
  room: ReactNode;
  hint: string;
  // The tone the hint is said in: a verdict's, for the moment the hint says one. Unsaid, none.
  hintTone?: HintTone;
  // Technical mode: the left panel is the dock's, wider and with no panel drawn round it, and the
  // hint goes. The header's pill switches it.
  technical: boolean;
  onTechnical: (on: boolean) => void;
  // The chat is read large, over the room: it reaches left to the left panel, and the hint goes.
  wideChat: boolean;
};

function onResize(onChange: () => void): () => void {
  window.addEventListener('resize', onChange);
  return () => window.removeEventListener('resize', onChange);
}

// What takes the focus in a panel that has just come: its heading, which takes it without
// joining the order Tab goes round in, so that the panel is named to whoever cannot see it and
// Tab goes on into it; or, in a panel with no heading, its first control that takes a press.
function landingIn(panel: HTMLElement): HTMLElement | null {
  const heading = panel.querySelector<HTMLElement>('h2, h3, [role="heading"]');
  if (heading !== null) {
    if (!heading.hasAttribute('tabindex')) heading.tabIndex = -1;
    return heading;
  }
  return panel.querySelector<HTMLElement>(
    'button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])',
  );
}

// The window's width, which is the stage's: it fills the page, under nothing.
function useWindowWidth(): number {
  return useSyncExternalStore(onResize, () => window.innerWidth);
}

// The stage's frame, the other branch's live page laid out for any window: the room fills it, and
// over the room float the header (the title, Technical and the reset), the left panel, the chat,
// the hint, and on the fake backend a small tag that says so. The panels' widths follow the
// window's (--left-w and --chat-w, from stageShape), and the room is told how much of it all
// this covers (useStageInsets), so that its camera frames it in what is left. Each part keeps its
// place in the tree whatever the others hold, so that the room and the chat stay mounted while
// the left panel changes.
//
// A window under 1013 px wide re-flows the stage (data-narrow, stageShape): the room is a band
// across its top, the header a column at the band's left (--head-w), and the panels stand side
// by side under the band. There, with technical on and no room for the dock and the chat side by side,
// the dock takes the whole width and the chat stands aside (data-chat-aside): it stays mounted,
// and comes back as technical mode goes.
//
// The left panel changes with the step, and gives its place to the technical dock and takes it
// back. A press in it is often what makes it go, the keyboard still on the button pressed: the
// browser then drops the focus to the page, and the next Tab starts from the top. So as the
// panel changes (`panel`), a focus that fell to the page from the panel goes to the panel that
// came, on its heading. And whatever the focus does, the panel that came starts at its top: the
// box that scrolls a panel on a short screen is the stage's, and would keep the place the last
// panel was scrolled to.
//
// Only that focus. One that is anywhere else, as in the chat, or resting on the room's box,
// stays. And so does one that is on the page for another reason: nobody ever put it anywhere;
// the visitor took it off the panel themselves, with a press beside it; or it fell from
// somewhere else, as from the chat's box, which is disabled while the agent answers and takes
// the focus back once it has (ChatInput). The stage follows where the focus is put (`fell`):
// in the panel, and nowhere else since, is the one case in which the panel that comes takes it.
//
// The notices are drawn here too, main's own (NoticeToasts), which App draws at the page's bottom
// right over every other screen: on the stage that corner is the chat's box and Send, so they
// stand in the band the panels leave free, over the hint (StageLayout.css). They say plain
// words to a visitor, and the backend's own while technical mode is on.
export function StageLayout({
  view,
  title,
  sub,
  panel,
  left,
  chat,
  room,
  hint,
  hintTone = null,
  technical,
  onTechnical,
  wideChat,
}: StageLayoutProps): JSX.Element {
  const width = useWindowWidth();
  const calm = useCalmMotion();
  const { notices, dismiss } = useNotices();
  const shape = stageShape(width, technical);
  const insets = useMemo(() => stageInsets(width, technical), [width, technical]);
  // How much of the room's foot the hint's band keeps, one line of the hint or two (stageInsets):
  // the notices stand over it.
  const style = {
    '--left-w': `${shape.left}px`,
    '--chat-w': `${shape.chat}px`,
    '--room-foot': `${insets.bottom}px`,
    ...(shape.narrow && { '--head-w': `${shape.head}px` }),
  } as CSSProperties;
  const leftBox = useRef<HTMLDivElement>(null);
  const held = useRef(panel);
  // Whether the focus was last put in the left panel, and has been put nowhere else since:
  // wherever it is now, on what it was put on or fallen to the page.
  const fell = useRef(false);
  useEffect(() => {
    const checks = new Set<ReturnType<typeof setTimeout>>();
    const onFocusIn = ({ target }: FocusEvent) => {
      fell.current = target instanceof Node && (leftBox.current?.contains(target) ?? false);
    };
    // The focus left for the page itself. If what it left is still there to hold it a moment
    // later, it was taken off, as by a press beside it: it did not fall. What was disabled as
    // it was pressed, or went with its panel, could not have kept it.
    const onFocusOut = ({ target, relatedTarget }: FocusEvent) => {
      if (relatedTarget !== null || !(target instanceof HTMLElement)) return;
      const check = setTimeout(() => {
        checks.delete(check);
        const onThePage = document.activeElement === document.body;
        if (onThePage && target.isConnected && !target.matches(':disabled')) fell.current = false;
      }, 0);
      checks.add(check);
    };
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      checks.forEach(clearTimeout);
    };
  }, []);
  // Before the page is painted, so that the focus is never seen on the page between the two.
  useLayoutEffect(() => {
    if (held.current === panel) return;
    held.current = panel;
    // The panel that came starts at its top, however far the one before it was scrolled: the
    // box that scrolls is the stage's own, which stays as its panels come and go.
    if (leftBox.current !== null) leftBox.current.scrollTop = 0;
    const lost = document.activeElement === null || document.activeElement === document.body;
    if (!lost || !fell.current || leftBox.current === null) return;
    // The stage never scrolls, and the panel that came is at its top.
    landingIn(leftBox.current)?.focus({ preventScroll: true });
  }, [panel]);

  return (
    <StageInsetsContext value={insets}>
      <div
        className="stage-layout"
        style={style}
        data-narrow={shape.narrow || undefined}
        data-chat-aside={shape.chat === 0 || undefined}
        data-technical={technical || undefined}
        data-wide-chat={wideChat || undefined}
        data-calm={calm || undefined}
      >
        <StageHeader
          view={view}
          title={title}
          sub={sub}
          technical={technical}
          onTechnical={onTechnical}
        />
        <div ref={leftBox} className="stage-left" data-panel={panel}>
          {left}
        </div>
        <div className="stage-room">{room}</div>
        <div className="stage-chat">{chat}</div>
        <HintBar hint={hint} tone={hintTone} hidden={technical || wideChat} />
        <NoticeToasts notices={notices} onDismiss={dismiss} technical={technical} />
        {view.fake && <p className="stage-tag">Fake backend · nothing here is real</p>}
      </div>
    </StageInsetsContext>
  );
}
