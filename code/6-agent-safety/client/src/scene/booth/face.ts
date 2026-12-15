// The robot's face as a request of its agent's is stopped at the door: the red eyes come as the
// request is stamped there, not as it sets off (the mockup's denyAtDoor, which the live page
// plays as its capsule reaches the door), stay while the request holds there, and then give way
// to the mood the director last set, since the stop or before it, as the live page's turn ends
// plain after its stop has played (lvFinish): a robot whose run goes on to a tool after a stop
// does not work there red-eyed until the run ends.
//
// The director sends the stop's `mood stopped` right after the stopped request, with nothing
// but that request's return between: that is how the room knows whose it is. Any other `mood
// stopped`, as for the records kept out of reach, is shown at once.
import type { Mood } from '../robot/robot';
import type { Watch } from './requests';

// How a mood comes to be shown: `set` by the director now; shown `again`, as a stop's face
// goes and gives back the mood the director set before it; or the stop of a request that set
// off while the robot `slept`, which is no face for a robot that is up by the time the request
// is stopped (conduct.ts).
export type Shown = 'set' | 'again' | 'slept';

export type StopFace = {
  // A request is stopped: what the room watches it for. The `mood stopped` that comes next is
  // its own. `slept`: it sets off while the robot sleeps.
  stopped(slept?: boolean): Watch;
  // A mood the director sets.
  mood(next: Mood): void;
  // Whether a stop's face waits for its request, which is still on its way to the door.
  riding(): boolean;
  // Any other command: a `mood stopped` after it is no request's.
  other(): void;
  // Nothing waits: a room that starts over.
  clear(): void;
};

// A stopped request as the face follows it: whether it has reached the door, and held there,
// and whether it set off while the robot slept.
type Stopped = { arrived: boolean; held: boolean; slept: boolean };

export function createStopFace(show: (mood: Mood, how: Shown) => void): StopFace {
  // The stopped request sent last, with nothing but its return after it.
  let sent: Stopped | null = null;
  // The request whose stop the robot's face is for, until it has held at the door.
  let face: Stopped | null = null;
  // The mood the director last set, a request's stop apart: what the robot shows but for the
  // stop, and goes back to after it. A room that starts over is at rest.
  let last: Mood = 'idle';
  return {
    stopped(slept = false) {
      const request: Stopped = { arrived: false, held: false, slept };
      sent = request;
      return {
        arrived() {
          request.arrived = true;
          if (face === request) show('stopped', slept ? 'slept' : 'set');
        },
        held() {
          request.held = true;
          if (face !== request) return;
          face = null;
          // Not a joy from before the stop: shown again, it would hop and cheer. It is shown
          // `again`: the director set it before, and a robot asleep is not stirred by it twice.
          show(last === 'happy' ? 'idle' : last, 'again');
        },
      };
    },
    mood(next) {
      const request = sent;
      sent = null;
      if (next === 'stopped' && request !== null && !request.held) {
        face = request;
        if (request.arrived) show('stopped', request.slept ? 'slept' : 'set');
        return;
      }
      last = next;
      // While the request is on its way the robot is as the director says; while it holds at
      // the door the red eyes stay, and the director's word waits for the hold's end.
      if (face === null || !face.arrived) show(next, 'set');
    },
    riding: () => face !== null && !face.arrived,
    other() {
      sent = null;
    },
    clear() {
      sent = null;
      face = null;
      last = 'idle';
    },
  };
}
