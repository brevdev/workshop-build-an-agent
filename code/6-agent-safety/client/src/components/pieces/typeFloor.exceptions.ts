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
    selector: '.pieces-error',
    size: '13px',
    why: "Why a piece failed, in the lab's own words, all of them, as they came: lines from OpenShell or from room.py, in the size of the real thing behind a piece, so that a line of them holds in a panel 320 px wide.",
  },
];
