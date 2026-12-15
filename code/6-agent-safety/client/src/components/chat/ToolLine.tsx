import type { ChatMessage, MenuModel } from '../../api/types';
import { ToolChip, ToolChipGroup } from '../ToolChip';

// The fewest of the same call in a row that show as one line.
const GROUPED_FROM = 3;

// The agent's tool calls that read the same and came in a row, from one model's turns, as the
// chat's quiet lines: main's own (ToolChip), "Used Web Fetch ›", in the look of the other
// branch's. What went in and what came back, as the tool gave them, stay behind the chevron: a
// tool's raw result never shows in the chat unasked. Three or more of the same show as one line
// that counts them (ToolChipGroup).
export function ToolLine({ calls, model }: { calls: ChatMessage[]; model: MenuModel | null }) {
  if (calls.length >= GROUPED_FROM) return <ToolChipGroup messages={calls} model={model} />;
  return calls.map((call) => <ToolChip key={call.id} message={call} model={model} />);
}
