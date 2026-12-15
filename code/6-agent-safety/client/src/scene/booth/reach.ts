// How long a request takes to reach the door: its flight, and its last step to the door's
// middle, where main's capsule stops (room/tube.ts, Capsules.stopped and leaves, whose own
// numbers these are: requests.test.ts holds the two together). The room flies its requests by
// it (requests.ts), and the director says it with a stop (denyAtDoor.arrives), so that the
// guard's hand goes up as the request gets there.
//
// And how a key is typed into its bar in the caption over the room, as it goes into the safe:
// in so many dots, one after another, in so many ms for them all. The caption types each bar
// by it (components/Room3D/BoothWords.tsx), one bar after another, and the room part waits as
// long for each before the keys drop, and `rest` more (index.ts): the page draws a caption a
// frame or two after the room says it, and so the last dot is in before a key is in the air.
// As the keys drop the caption says them added, and stays so for `done` ms.
//
// This module imports nothing, and must not: the director reads it, and what the director
// imports is in the page's first chunk, where nothing of the room's renderer may be
// (test/entryGraph.test.ts).
export const REACH_MS = 1700 + 300;
export const KEY_TYPING = { dots: 8, ms: 1300, rest: 180, done: 2600 };
