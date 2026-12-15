// The text of this folder's stylesheets that is set under the 16 px base type, each with the size
// it is set at and why. styles/typeFloor.test.ts reads this file: a rule under the floor that is
// not declared here fails it, and so does one under 12 px, declared or not.
//
// The technical dock is the one place on the stage that is dense by design: it shows the real
// OpenShell to those who ask for it, behind the Technical switch, at the other branch's sizes.
// The TUI's screen itself is not among these: tui.js scales its font to fit the screen's 116
// columns in its box, in an inline style, as a terminal does, and its large view is where it is
// read.
export const EXCEPTIONS: { selector: string; size: string; why: string }[] = [
  {
    selector: '.tech-kick',
    size: '13px',
    why: "The dock's header line, what this is: a secondary label in capitals, spaced wide, at the other branch's size, so that the TUI under it leads.",
  },
  {
    selector: '.tech-chip',
    size: '13px',
    why: "The steps so far, as chips: up to six of them over the TUI in a dock 480 px wide, at the other branch's size, so that they take two or three rows and leave the TUI its height.",
  },
  {
    selector: '.tech-why',
    size: '13px',
    why: "Why the sandbox was not added, under the chips: one line or two that come and go between the chips and the TUI, at the chips' size, so that the TUI under them keeps its height.",
  },
  {
    selector: '.tech-tui .ost-k, .tech-tui-large .ost-big .ost-k',
    size: '12px',
    why: "The TUI's row of keys: eleven of them in one row under the screen, each with its whole word. The other branch sets them at 11 px in the dock; here they are at the least the floor allows.",
  },
  {
    selector: '.tech-tui .ost-note, .tech-tui-large .ost-big .ost-note',
    size: '12px',
    why: "The line under the TUI's keys, where the server's note or a key's refusal shows: one quiet line of a terminal's frame. The other branch sets it at 11 px in the dock; here it is at the least the floor allows.",
  },
  {
    selector: '.tech-tui .ost-off',
    size: '13px',
    why: "Why there is no TUI, in the server's words, inside the terminal's frame, in its monospace: a note for whoever runs the demo, at the other branch's size.",
  },
  {
    selector: '.tech-tui-large .ost-head',
    size: '13px',
    why: "The large view's head, which names the command and says it is read only: the title bar of a terminal's window, at the other branch's size, so that the screen under it has the room.",
  },
  {
    selector: '.tech-tui-large .ost-close',
    size: '12px',
    why: "The large view's Close, a small button in its title bar, at the other branch's size, the size of the keys under the screen.",
  },
  {
    selector: '.tech-log',
    size: '12px',
    why: "The backend's commands and the sandbox's raw log lines, in monospace: a line is 150 to 250 characters long and the dock shows them as a terminal would, at the other branch's size, for those who asked to see the real thing.",
  },
];
