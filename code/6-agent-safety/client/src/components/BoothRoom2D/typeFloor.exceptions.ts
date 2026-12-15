// What BoothRoom2D.css sets under the booth's 16 px type floor, each with its reason: the floor's
// test (styles/typeFloor.test.ts) reads this list, and holds everything else in the folder to
// the floor.
export const EXCEPTIONS: { selector: string; size: string; why: string }[] = [
  {
    selector: '.booth2d-plate',
    size: 'var(--text-sm)',
    why:
      "A rule plate's host and port, a label of the diagram: the live page's rule pill is " +
      '14 px mono too (mockup 13, .rpill), and the band under the plan holds four rows of them ' +
      'at 1366 x 768, eight plates with hosts of thirty letters among them; at 16 px it would ' +
      'hold fewer.',
  },
];
