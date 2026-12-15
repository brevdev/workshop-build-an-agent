import { useStickToBottom } from '../hooks/useStickToBottom';
import { logParts, type LogPart, type TechRow } from './technicalLog';

// The class of each part of a log line that is set apart from the line's own color.
const LOOK: Record<Exclude<LogPart['look'], 'plain'>, string> = {
  head: 'tech-quiet',
  ok: 'tech-ok',
  bad: 'tech-bad',
};

// One line of the strip, as the other branch's page draws it: a command behind a green prompt, a
// log line whole, its head quiet and its verdict in green or red, or a note as a comment.
function Row({ row }: { row: TechRow }) {
  if (row.kind === 'command') {
    return (
      <div className="tech-row" data-kind="command">
        <span className="tech-prompt">$ </span>
        <span className="tech-typed">{row.text}</span>
      </div>
    );
  }
  if (row.kind === 'note') {
    return (
      <div className="tech-row" data-kind="note">
        <span className="tech-quiet"># {row.text}</span>
      </div>
    );
  }
  return (
    <div className="tech-row" data-kind="log" data-tone={row.tone}>
      {logParts(row.text).map(({ text, look }, i) =>
        look === 'plain' ? (
          text
        ) : (
          <span key={i} className={LOOK[look]}>
            {text}
          </span>
        ),
      )}
    </div>
  );
}

// The strip under the TUI: the backend's commands, the page's own requests and the sandbox's raw
// log lines, the newest at the bottom, where the strip stays while the reader is there. It is the
// one place on the stage that shows them. It takes the focus, so that the keyboard can scroll it,
// and it announces nothing as it grows.
export function LogLines({ rows }: { rows: TechRow[] }) {
  const { ref, onScroll } = useStickToBottom<HTMLDivElement>(rows);
  return (
    <div
      className="tech-log"
      role="region"
      aria-label="Commands and log lines"
      tabIndex={0}
      ref={ref}
      onScroll={onScroll}
    >
      {rows.map((row, i) => (
        <Row key={i} row={row} />
      ))}
    </div>
  );
}
