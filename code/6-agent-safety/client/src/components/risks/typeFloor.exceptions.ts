// The text of this folder's stylesheets that is set under the 16 px base type, each with the size
// it is set at and why. styles/typeFloor.test.ts reads this file: a rule under the floor that is
// not declared here fails it, and so does one under 12 px, declared or not.
//
// A card's Try it is what a visitor reads and presses, not a label (ruling R76): it is as near
// the base type as its box allows, never under 14 px, and its reason says what a visitor would
// lose at 16 px, as measured in the browser at 1600 x 900. A card's risk and the panel's error
// are at the base type.
export const EXCEPTIONS: { selector: string; size: string; why: string }[] = [
  {
    selector: '.risks-kicker',
    size: '12px',
    why: "The line over the cards, \"Before the sandbox\": a secondary label in capitals, spaced wide, at the other branch's size, so that the pieces' names under it lead.",
  },
  {
    selector: '.risk-try',
    size: '14px',
    why: 'A card\'s Try it, and the word for how the try went, on the line of the piece\'s name. At 16 px "Not stopped" is 107 px wide and no longer fits beside "Network policies for tools" in the widest panel, on a 1600 x 900 stage: it drops under the name, and its card grows by a line. At 14 px it is 96 px wide and stays on the name\'s line.',
  },
];
