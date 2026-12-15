// The text of this folder's stylesheet that is set under the 16 px base type, each with the size
// it is set at and why. styles/typeFloor.test.ts reads this file: a rule under the floor that is
// not declared here fails it, and so does one under 12 px, declared or not.
export const EXCEPTIONS: { selector: string; size: string; why: string }[] = [
  {
    selector: '.pieces-kicker',
    size: '12px',
    why: 'The line over the rows, "OpenShell, one piece at a time": a secondary label in capitals, spaced wide, at the other branch\'s size, so that the rows under it lead.',
  },
  {
    selector: '.piece-row-sub',
    size: '13.5px',
    why: 'The line under a row\'s name, such as "A network rule for model calls" or "Applying": secondary to the name, which says what the row is or does, at the other branch\'s size, so that a row stays two lines high in the panel at its narrowest.',
  },
  {
    selector: '.revoke-list-host',
    size: '13px',
    why: "A host's address after its plain name, in brackets: the name beside it, at the base type, is what the visitor reads; the address is there for whoever wants it, in the stage's size for such text.",
  },
  {
    selector: '.piece-explainer-count',
    size: '12px',
    why: 'Which of the five pieces the explainer is about, "Piece 2 of 5", in a pill beside its title: a secondary label in capitals, spaced wide, as the line over the rows is.',
  },
  {
    selector: '.piece-explainer .block-rail-real-title',
    size: '14px',
    why: 'The line that opens the real thing behind a piece: quiet on purpose, at the foot of the explainer, so that the plain words over it lead and the raw text stays a step away.',
  },
  {
    selector: '.piece-explainer .block-rail-artifact',
    size: '13px',
    why: "The real thing behind a piece, a command or lines of policy, behind its fold: text for whoever opens it, set small enough that a line of it holds in a panel 320 px wide, a little over the other branch's 12.5 px.",
  },
  {
    selector: '.real-thing-expand, .real-thing-large-close',
    size: '14px',
    why: "Expand, at the end of a piece's explainer, and Close, at the head of what it opens: a control's label, a step under the base type, as the chat's Expand and Close are, so that Expand fits beside \"The real thing behind it\" in a panel 320 px wide. Each is 28 px tall or more, and its title says what it does.",
  },
  {
    selector: '.real-thing-large-text',
    size: '15px',
    why: "The real thing behind a piece read large: a policy's lines, up to 79 characters, and the commands, in the mono type, a step over the 13 px of the fold in the panel and the TUI's 12, so that a line of a policy holds on one line in the box from a stage about 800 px wide.",
  },
  {
    selector: '.pieces-error',
    size: '13px',
    why: "Why a piece failed, in the lab's own words, all of them, as they came: lines from OpenShell or from room.py, in the size of the real thing behind a piece, so that a line of them holds in a panel 320 px wide.",
  },
];
