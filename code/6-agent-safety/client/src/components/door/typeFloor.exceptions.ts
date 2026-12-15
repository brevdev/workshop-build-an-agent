// The text of this folder's stylesheets that is set under the 16 px base type, each with the size
// it is set at and why. styles/typeFloor.test.ts reads this file: a rule under the floor that is
// not declared here fails it, and so does one under 12 px, declared or not.
export const EXCEPTIONS: { selector: string; size: string; why: string }[] = [
  {
    selector: '.door-card-caption',
    size: '13px',
    why: "The card's caption, over the request: a secondary label in capitals, spaced wide, at the size of the other branch's captions, so that the request under it leads.",
  },
  {
    selector: '.door-card .approval-card-facts',
    size: '15px',
    why: "The Policy Prover's finding, one of main's extras under the question: a quiet line, at the other branch's size for it on its card at the door (15 px), so that the card stays short.",
  },
  {
    selector: '.door-card-fine',
    size: '14px',
    why: "The fine print under Approve and Reject, what a yes does: the card's small print, at the other branch's size for it (14 px), under the decision it is about.",
  },
];
