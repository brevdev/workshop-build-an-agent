// The type in BoothWords.css that stands under the 16 px floor, each with why (the floor's test,
// styles/typeFloor.test.ts, reads this). They are the other branch's tags over its room, small
// beside the things they name so that the room stays in sight: the bubble and the item label,
// which a visitor reads from a step back, are over the floor. Nothing is under 12 px: the other
// branch's two smaller sizes, a badge's maker at 9.5 px and its line at 11.5 px, come up to it.
// In the stylesheet's order.
export const EXCEPTIONS: { selector: string; size: string; why: string }[] = [
  {
    selector: '.booth-pill',
    size: '14px',
    why: "A rule's host and port beside its plate on the door, for a moment: small, as its plate.",
  },
  {
    selector: '.booth-request',
    size: '14px',
    why: 'The host and port a request at the door is for, riding over the request.',
  },
  {
    selector: '.booth-request-stamp',
    size: '12.5px',
    why: "The door's stamp on a request's tag, one word in capitals on its color.",
  },
  {
    selector: '.booth-request-why',
    size: '13.5px',
    why: "Why the door stopped a request, or let it out, under the tag's line.",
  },
  {
    selector: '.booth-host',
    size: '14px',
    why: 'The name of the host a request reached, over where it went.',
  },
  {
    selector: '.booth-badge-maker',
    size: '12px',
    why: "A maker's name in a badge's tile, where the folder of marks holds no mark for it: a wordmark beside the model's name.",
  },
  {
    selector: '.booth-badge-name',
    size: '14px',
    why: "A model's name on its badge by the Spark or the cloud, which the chat's header says too.",
  },
  {
    selector: '.booth-badge-line',
    size: '12px',
    why: "Where a badge's model runs, or that it answers: a second line under its name.",
  },
  {
    selector: '.booth-beat-kicker',
    size: '13px',
    why: "A caption's kicker, in spaced capitals over its title: which piece, or which beat.",
  },
];
