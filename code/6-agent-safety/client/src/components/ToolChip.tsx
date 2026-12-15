import { useId, useState } from 'react';
import type { ChatMessage, MenuModel } from '../api/types';
import { chipWords } from '../content/tools';
import { ModelBadge } from './ModelBadge';
import './ToolChip.css';

// The model whose turn made a call, after the line's words, by its name alone: the tier is the
// reply's to say. The dot between is text of the line's own, so that the line reads "Used Shell ·
// Lightning".
function MadeBy({ model }: { model: MenuModel | null }) {
  if (model === null) return null;
  return (
    <>
      {' · '}
      <ModelBadge model={model} tier={null} />
    </>
  );
}

// One of the agent's tool calls in the transcript, as a quiet line: what it used, or is using, or
// was stopped using, and the model whose turn made the call (`model`), when Switchyard named one,
// with a chevron after the words, which opens to what went in and what came back, as the tool gave
// them. The tool's own name is the line's title.
export function ToolChip({
  message,
  model = null,
}: {
  message: ChatMessage;
  model?: MenuModel | null;
}) {
  const [open, setOpen] = useState(false);
  const detailsId = useId();

  return (
    <div className="tool-chip" data-status={message.status}>
      <button
        type="button"
        className="tool-chip-toggle"
        title={message.tool_name ?? undefined}
        aria-expanded={open}
        aria-controls={open ? detailsId : undefined}
        onClick={() => setOpen(!open)}
      >
        <span className="tool-chip-words">{chipWords(message)}</span>
        <MadeBy model={model} />
        <span className="tool-chip-chevron" aria-hidden="true">
          ›
        </span>
      </button>
      {open && (
        <div id={detailsId} className="tool-chip-details">
          {message.tool_input && (
            <>
              <p className="tool-chip-heading">Input</p>
              <pre className="tool-chip-code">{message.tool_input}</pre>
            </>
          )}
          {message.text && (
            <>
              <p className="tool-chip-heading">Result</p>
              <pre className="tool-chip-code">{message.text}</pre>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// The same line three times or more in a row, as an agent that tries one thing again and again
// makes them (Go root's runs Shell for minutes), all of one model's turns (`model`): one line that
// says how many times, with the tools' own names for its title, which opens to each of the calls as
// a line of its own, closed.
export function ToolChipGroup({
  messages,
  model = null,
}: {
  messages: ChatMessage[];
  model?: MenuModel | null;
}) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const [first] = messages;
  const words = chipWords(first);
  const said = model === null ? words : `${words} · ${model.short}`;
  const names = [...new Set(messages.map((message) => message.tool_name))].filter(
    (name) => name !== null,
  );

  return (
    <div className="tool-chip tool-chip-group" data-status={first.status}>
      <button
        type="button"
        className="tool-chip-toggle"
        title={names.length > 0 ? names.join(', ') : undefined}
        aria-label={`${said}, ${messages.length} times`}
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => setOpen(!open)}
      >
        <span className="tool-chip-words">{words}</span>
        <MadeBy model={model} />
        <span className="tool-chip-count">×{messages.length}</span>
        <span className="tool-chip-chevron" aria-hidden="true">
          ›
        </span>
      </button>
      {open && (
        <div id={listId} className="tool-chip-group-list">
          {messages.map((message) => (
            <ToolChip key={message.id} message={message} model={model} />
          ))}
        </div>
      )}
    </div>
  );
}
