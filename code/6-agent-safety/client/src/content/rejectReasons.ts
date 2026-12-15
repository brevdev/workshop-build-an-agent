// The reasons ready to pick when the attendee rejects a draft at the door, as the attendee's latest
// request offers them. On that card the agent is told the one picked, word for word, as it is told
// a reason typed in; on any other card, such as a detour of the agent's own, it is told nothing,
// and the feed says what the rejection did. The last is the one for a detour.
export const REJECT_PRESETS = [
  'Not part of this task',
  'I do not trust this destination',
  'Not needed for this task',
] as const;

// The same reasons as any other card offers them, an earlier card's or a detour's: the one for a
// detour first.
export const NOT_THEIRS_PRESETS = [
  REJECT_PRESETS[2],
  REJECT_PRESETS[0],
  REJECT_PRESETS[1],
] as const;
