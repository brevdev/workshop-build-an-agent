// The text of this folder's stylesheets that is set under the 16 px base type, each with the size
// it is set at and why. styles/typeFloor.test.ts reads this file: a rule under the floor that is
// not declared here fails it, and so does one under 12 px, declared or not.
export const EXCEPTIONS: { selector: string; size: string; why: string }[] = [
  {
    selector: '.stage-eyebrow',
    size: '14px',
    why: "The line over the title, whose demo this is: a secondary label in capitals, spaced wide, at the other branch's size, so that the title under it leads.",
  },
  {
    selector: '.stage-tag',
    size: '13px',
    why: "The fake backend's tag in the corner, under the chat: a note for whoever runs the demo, quiet on purpose, at the other branch's size.",
  },
];
