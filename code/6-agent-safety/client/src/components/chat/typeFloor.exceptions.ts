// The text of this folder's stylesheets that is set under the 16 px base type, each with the size
// it is set at and why. styles/typeFloor.test.ts reads this file: a rule under the floor that is
// not declared here fails it, and so does one under 12 px, declared or not.
//
// What the visitor reads to follow the story, and what they ask with, is not here: the bubbles,
// the shell's own lines, an error, a verdict, the chips under "Try asking" and what the box says
// are at the base type or over it. Here are the labels, the quiet lines, and two things that
// must fit where they stand.
export const EXCEPTIONS: { selector: string; size: string; why: string }[] = [
  {
    selector: '.live-chat-kicker',
    size: '13px',
    why: "The panel's title, \"Chat with your agent\": a label in small capitals, spaced wide, at the other branch's size, which leaves the agent's line under it to lead.",
  },
  {
    selector: '.live-chat-where',
    size: '15px',
    why: "Where the agent is, under its line (\"no shell yet\", \"in the sandbox\"): at the size of the line it stands under, which is 15 px to hold two models' names. At the base type the secondary line would be the larger of the two.",
  },
  {
    selector: '.live-chat-who',
    size: '15px',
    why: "The agent's line, \"Deep Agents · Open A + Frontier A\": one line, at the other branch's size, which holds two models' names in the panel's width where the base type would cut them.",
  },
  {
    selector: '.live-chat-expand',
    size: '14px',
    why: "Expand, in the panel's corner beside its title: a control's label, a step under the base type, so that its word fits beside the title in a panel 300 px wide. The button is 32 px tall, and its title says what it does.",
  },
  {
    selector: '.live-chat-new',
    size: '14px',
    why: 'New conversation, at the head\'s right under Expand: a control\'s label at Expand\'s size, so that it fits beside "in the sandbox" in a panel 300 px wide. The button is 28 px tall; while it waits, its title says why.',
  },
  {
    selector: '.live-chat-label',
    size: '12px',
    why: 'The headings over the asks, "Try asking" and "Risky asks": labels in small capitals, spaced wide, at the other branch\'s size.',
  },
  {
    selector: '.live-chat-risky-chip',
    size: '14px',
    why: "A risky ask's chip, with what its play came to, on a stage under 900 px tall (the rule is under a query on the height; from 900 px they are at the base type). Nine of them at the base type in a panel 267 px wide take seven rows, which at 1366 x 768 leaves the log 116 px: the first test's verdict then stands with its head under the log's top edge, and the visitor's ask and the camera's line are scrolled out. The log is where the story is told. At 14 px, the least a control is set at, the nine keep to six rows over a log of 159 px there, and of 111 px at 1280 x 720. The other branch sets them at 11.5 px and their outcome at 8.5 px.",
  },
  {
    selector: '.live-chat-divider',
    size: '14px',
    why: "The line where the sandbox begins (\"Sandbox added. From here on, your agent is in the sandbox.\"): a quiet rule across the log, at the size of the camera's lines it stands among, so that it marks the change without reading as one more message.",
  },
  {
    selector: '.live-chat-audit',
    size: '14px',
    why: "A line of the audit log between the messages: a quiet line, a step under the base type as main's tool calls are (the owner's call of 2026-11-04), so that the conversation leads. The other branch sets it at 12 px; the chat read large sets it at the base.",
  },
  {
    selector: '.live-chat-error b',
    size: '12px',
    why: 'The word "Error" over a line in the error look: a label in small capitals, at the other branch\'s size. The line under it is at the base type.',
  },
  {
    selector: '.live-chat-verdict b',
    size: '12px',
    why: 'The head of a verdict, such as "Blocked by OpenShell": a label in small capitals, at the other branch\'s size, over its line at the base type.',
  },
  {
    selector: '.live-chat-box[data-long]::placeholder',
    size: 'clamp(13px, calc((var(--chat-w, 344px) - 126px) / 13.4), 16px)',
    why: 'Why the box takes no words, "Typing opens in the sandbox", and that reason alone: at the base type it does not fit the box in a panel under about 340 px wide, and a reason cut short says nothing. It is as large as the panel lets it be, never under 13 px. "Ask your agent" and "One moment" are at the base type.',
  },
];
