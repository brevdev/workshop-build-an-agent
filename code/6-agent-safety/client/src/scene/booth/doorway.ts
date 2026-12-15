// What the room part tells the pieces part of a request the door let out, which no command
// says: how it set off, and whether it is still on its way. A `flick` says when its request
// would get to the door; the room part, which flies the requests (requests.ts), knows whether
// it does. The pieces part opens the door for one that gets there, and for no other
// (pieces/index.ts).
//
// The two parts hear the same commands, the room part first (world.ts): it says how the
// request of a `capsule … leaves` set off, and the pieces part takes that with the `flick` that
// follows it. There is one of these for a world, found by the world's tweens, which every part
// is handed.
import type { Tweens } from '../engine/tween';

// A request's flight to the door. `lost` once it will not get there: its capsule was taken for
// another request, or the room's requests were cleared.
export type Flight = { lost: boolean };

export type Doorway = {
  // The room part: the request just let out set off with a capsule, on this flight; or with
  // none to show (null), as while every capsule stands at the door: it never gets there.
  leaves(flight: Flight | null): void;
  // The pieces part: how the request its flick is for set off, taken once. Undefined where the
  // room part said nothing since: the flick is no request's of the room's.
  taken(): Flight | null | undefined;
};

const ways = new WeakMap<Tweens, Doorway>();

export function doorwayOf(tweens: Tweens): Doorway {
  let way = ways.get(tweens);
  if (way === undefined) {
    let said: Flight | null | undefined;
    way = {
      leaves(flight) {
        said = flight;
      },
      taken() {
        const flight = said;
        said = undefined;
        return flight;
      },
    };
    ways.set(tweens, way);
  }
  return way;
}
