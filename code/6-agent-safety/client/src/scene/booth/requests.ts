// The requests on their way: main's capsules (room/tube.ts), in a group of their own, so that the
// room can say where each is, and which. There is no tube here: a request flies from the tool
// that made it, or from over the robot's head, to the door's middle, where it waits to be
// checked, and leaves through the door; one that was stopped holds there, and goes back the way
// it came (mockup 13, 924–926 and its bounceBack; the live page's lvOrigin, lvNetAllowed and
// lvNetDenied). One that was stopped is seen there before it goes: sent back while it is still
// on its way, or before it has held at the door for HOLD_MS, it goes back once it has. One that
// waits there for the visitor stays until its own return, or until it is let out, whatever
// other request comes and goes meanwhile, and whichever other waits there beside it; let out,
// it goes out through the door from where it stands, at once. The room is told when a request has reached the door
// (each, Watch): the door's stamp, the guard's hand and the robot's face go by that. With calm
// motion none flies: one stopped stands at the door at once and is gone when it goes back,
// after the same hold, and one that leaves, or comes back, is not shown.
import {
  type Curve,
  CurvePath,
  Group,
  type Object3D,
  QuadraticBezierCurve3,
  Vector3,
} from 'three';
import type { ToolId } from '../commands';
import type { Tweens } from '../engine/tween';
import type { Particles } from '../room/particles';
import { Capsules, TUBE_ROUTE } from '../room/tube';
import { doorwayOf, type Flight } from './doorway';
import { CAP_WAIT, OUTSIDE } from './layout';
import { REACH_MS } from './reach';

// How high a request's flight to the door arcs over its ends.
const FLIGHT_LIFT = 1.0;

// How long a request takes to reach the door is REACH_MS (reach.ts), which the director reads
// too, from there: nothing that the page loads at once may import this module, which brings
// three with it.
export { REACH_MS };
// How long a request that was stopped holds at the door before it goes back (the live page's
// lvNetDenied: 1.4 s).
export const HOLD_MS = 1400;

// How often a request that waits out of sight for its turn at the door looks for a capsule
// that has come free.
const RETRY_MS = 250;

// Where the requests that are stopped at the door stand, each by how far over the door's
// middle, in the scene's units: the first at the middle; the next under it, and the next over
// it. Each has its own from when it sets off, and keeps it: two or three at one point drew as
// one capsule.
const BESIDE = [0, -0.34, 0.34];

// What the room is told of a stopped request: that it has reached the door, and that it has
// held there for its time.
export type Watch = { arrived?: () => void; held?: () => void };

// A request stopped at the door: its capsule, which is another once the room has stood it there
// again, and none while it waits out of sight; its color and the way it came by, for that; whether it has reached the door, and held
// there for its time; which of the places there is its own (BESIDE), from when it sets off,
// or none while it waits out of sight; the return that came for it before then, which waits
// until it has; and what the room is told of it.
type Stop = {
  capsule: Group | null;
  tone: Request['tone'];
  way: CurvePath<Vector3>;
  arrived: boolean;
  held: boolean;
  place: number | null;
  back: Pick<Request, 'tone' | 'id'> | null;
  watch: Watch;
};

// A request as its `capsule` command says it: `id` names it for the words over the room, and
// `from` is the tool it leaves from.
export type Request = {
  outcome: 'leaves' | 'stopped' | 'returns' | 'passes';
  tone: 'ok' | 'bad' | 'key';
  id?: string;
  from?: ToolId;
};

// How a request is sent. `watch`: what the room is told of one that is stopped. `still`: one
// that is stopped stands at the door at once, as in a room drawn at rest.
export type Sending = { watch?: Watch; still?: boolean };

export type Requests = {
  // The group the capsules are in: nothing in it is a thing to point at.
  group: Group;
  // A request sets off, is stopped at the door, comes back, or is let out from the door.
  send(request: Request, how?: Sending): void;
  // None out: a snapshot.
  clear(): void;
  // The glows of those on their way shimmer.
  update(now: number): void;
  // Where each request on its way is, in the scene's frame, in the order the room holds them,
  // with the id its command gave it, if it gave one, and whether it has reached the door.
  each(found: (at: Vector3, id: string | undefined, arrived: boolean) => void): void;
  // Where a request waits at the door, in the scene's frame, into `at`.
  waitsAt(at: Vector3): Vector3;
};

export type RequestsParts = {
  tweens: Tweens;
  // Draws in the frame the group is put in.
  fx: Particles;
  calm: () => boolean;
  // The point just over the robot's head, in that frame.
  head: () => Vector3;
  // Where a tool's requests leave from, in that frame; null for a tool that has no such place,
  // or is not in the room: its requests leave from the robot's head.
  originOf: (tool: ToolId) => { x: number; y: number; z: number } | null;
};

export function createRequests(parts: RequestsParts): Requests {
  const { tweens, fx, calm } = parts;
  const door = doorwayOf(tweens);
  const group = new Group();
  group.name = 'capsules';
  const wait = new Vector3(CAP_WAIT.x, CAP_WAIT.y, CAP_WAIT.z);
  // A request's way to the door from `from`: to the door's middle, or for one that is stopped
  // to its own place there (`to`).
  const flight = (from: Vector3, to: Vector3 = wait): CurvePath<Vector3> => {
    const over = from.clone().lerp(to, 0.5);
    over.y += FLIGHT_LIFT;
    const path = new CurvePath<Vector3>();
    path.add(new QuadraticBezierCurve3(from, over, to.clone()));
    return path;
  };
  // What main's capsules take of a tube: the way a request sets off by, which each keeps as its
  // own; and what happens at a way's near end, where one that comes back lands in a little puff
  // of dust.
  let settingOff = false;
  const way = {
    curve: flight(parts.head()),
    pop(dust: Particles, rode?: Curve<Vector3>): void {
      if (!settingOff) dust.puff((rode ?? way.curve).getPointAt(0), 0.3, 6);
    },
  };
  const capsules = new Capsules(group, way, tweens, fx, {
    ...TUBE_ROUTE,
    wait,
    out: new Vector3(OUTSIDE.x, OUTSIDE.y, OUTSIDE.z),
  });
  // The id each capsule out wears: none once it hides, or goes again for another request.
  const ids = new Map<Object3D, string>();
  // The requests stopped at the door, by their capsules, the newest last: none once its capsule
  // hides, or goes again for another request.
  const stops = new Map<Group, Stop>();
  // The capsules still on their way to the door, each with its flight, which owns the wait
  // for it.
  const flying = new Map<Object3D, Flight>();
  // The capsule main's capsules hold at the door, which they let go as they take the next.
  let atDoor: Group | null = null;
  // The requests that wait for the visitor out of sight, each with its id, the oldest first:
  // those stopped while every capsule stood for a stopped request already. Each stands at the
  // door when a capsule is free for it.
  const unseen: { stop: Stop; id: string | undefined }[] = [];
  // When each capsule out was sent, by the count of sendings: the oldest in the air is the one
  // that gives up its capsule when all are out.
  const sent = new Map<Object3D, number>();
  let sendings = 0;
  // The owner of the wait for a capsule to come free, for a request that waits out of sight.
  const retry = {};
  const point = new Vector3();

  function forget(): void {
    for (const capsule of ids.keys()) if (!capsule.visible) ids.delete(capsule);
    for (const capsule of stops.keys()) if (!capsule.visible) release(capsule);
    for (const capsule of flying.keys()) if (!capsule.visible) lands(capsule);
  }

  // A stopped request's time at the door is over, as far as the room can see it, before its
  // hold has run out: the room, which was told it arrived, is told so, and waits for it no more.
  function holdOver(stop: Stop): void {
    if (!stop.arrived || stop.held) return;
    stop.held = true;
    stop.watch.held?.();
  }

  // A capsule is no stopped request's any more: its hold is over, and what waited for it.
  function release(capsule: Group, tell = true): void {
    const stop = stops.get(capsule);
    if (stop === undefined) return;
    if (tell) holdOver(stop);
    tweens.cancel(stop);
    stops.delete(capsule);
    if (atDoor === capsule) atDoor = null;
  }

  // The capsules that are out.
  const out = () => group.children.filter((capsule) => capsule.visible);

  // Main's capsules are few, and when all are out they take the oldest for the next request,
  // whichever it is. A request that was stopped is never the one, at the door or on its way
  // there: its stop is told to the door by its own time (the pieces part), and would find no
  // request there. The room takes the oldest of those that leave or come back out first, so
  // that its capsule is the one free. False when every capsule is a stopped request's, and
  // none can be taken.
  function makesRoom(): boolean {
    const all = out();
    if (all.length < group.children.length) return true;
    const inTheAir = all
      .filter((capsule) => !stops.has(capsule as Group))
      .sort((a, b) => (sent.get(a) ?? 0) - (sent.get(b) ?? 0));
    const oldest = inTheAir[0] as Group | undefined;
    if (oldest === undefined) return false;
    release(oldest);
    lands(oldest);
    ids.delete(oldest);
    capsules.drop(oldest);
    return true;
  }

  // A capsule is free: the request that has waited out of sight the longest stands at the door
  // again, where it reached the door and held long ago; beside the one main's capsules hold
  // there, if they hold one, which keeps its place.
  function nextStands(): void {
    tweens.cancel(retry);
    if (unseen.length === 0) return;
    // Every capsule is out, one of them on its way back from the door: when it is in.
    if (out().length === group.children.length) {
      tweens.after(RETRY_MS, nextStands, retry);
      return;
    }
    const { stop, id } = unseen.shift()!;
    const newest = way.curve;
    way.curve = stop.way;
    stop.place = freePlace();
    stop.capsule = capsules.stopped(stop.tone, true, atDoor !== null, placeAt(stop.place));
    way.curve = newest;
    sent.set(stop.capsule, (sendings += 1));
    lands(stop.capsule);
    stop.arrived = true;
    stop.held = true;
    stops.set(stop.capsule, stop);
    wears(stop.capsule, id);
    atDoor ??= stop.capsule;
    // And the next of them, while a capsule is free.
    nextStands();
  }

  // A request stopped while every capsule is a stopped request's: it cannot be shown, so it is
  // at its end at once, stopped at the door out of sight, where it waits for a capsule if it
  // waits for the visitor. The room is told it arrived and held.
  function stopsUnseen(tone: Request['tone'], id: string | undefined, watch: Watch): void {
    const stop: Stop = {
      capsule: null,
      tone,
      way: way.curve,
      arrived: true,
      held: true,
      place: null,
      back: null,
      watch,
    };
    watch.arrived?.();
    watch.held?.();
    unseen.push({ stop, id });
  }

  // Whether a request waits out of sight under `id`.
  const waitsUnseen = (id: string | undefined) =>
    id !== undefined && unseen.some((each) => each.id === id);

  // The request that waits out of sight under `id`, taken out of the wait: it was decided.
  function decidedUnseen(id: string | undefined): boolean {
    const at = id === undefined ? -1 : unseen.findIndex((each) => each.id === id);
    if (at >= 0) unseen.splice(at, 1);
    return at >= 0;
  }

  // A capsule is on its way to the door no more, before it got there: it was taken for another
  // request, or the requests were cleared. Its flight is lost, for what waits on it (doorway.ts).
  function lands(capsule: Object3D): void {
    const flight = flying.get(capsule);
    if (flight === undefined) return;
    flight.lost = true;
    tweens.cancel(flight);
    flying.delete(capsule);
  }

  // A capsule sets off for the door, which it reaches in REACH_MS: its flight, which is over
  // as it gets there, and lost if the capsule is taken for another request first (lands).
  function flies(capsule: Object3D): Flight {
    lands(capsule);
    const flight: Flight = { lost: false };
    flying.set(capsule, flight);
    tweens.after(
      REACH_MS,
      () => {
        if (flying.get(capsule) === flight) flying.delete(capsule);
      },
      flight,
    );
    return flight;
  }

  // Whether a stop is still its capsule's, and its capsule out.
  const stands = (stop: Stop): stop is Stop & { capsule: Group } =>
    stop.capsule !== null && stops.get(stop.capsule) === stop && stop.capsule.visible;

  // A capsule stands for a request stopped at the door, which it reaches in `reach` ms: the
  // room is told, the request holds there for HOLD_MS, and the return that came for it
  // meanwhile plays then. `beside`: it stands beside the one main's capsules hold there, which
  // they hold still.
  function stopsAt(
    capsule: Group,
    tone: Request['tone'],
    reach: number,
    watch: Watch,
    place: number,
    beside = false,
  ): void {
    release(capsule);
    lands(capsule);
    const stop: Stop = {
      capsule,
      tone,
      way: way.curve,
      arrived: false,
      held: false,
      place,
      back: null,
      watch,
    };
    stops.set(capsule, stop);
    const hold = () => {
      // Not if its capsule went meanwhile, or goes for another request now.
      if (!stands(stop)) return;
      stop.held = true;
      stop.watch.held?.();
      if (stop.back !== null) goesBack(stop.capsule, stop.back.tone, stop.back.id);
    };
    const arrive = () => {
      if (!stands(stop)) return;
      stop.arrived = true;
      if (!beside || atDoor === null) atDoor = stop.capsule;
      stop.watch.arrived?.();
      tweens.after(HOLD_MS, hold, stop);
    };
    if (reach > 0) tweens.after(reach, arrive, stop);
    else arrive();
  }

  // The first of the places at the door that no stopped request has: one on its way there has
  // its place already. The first place where every one is taken, which three capsules never
  // come to.
  function freePlace(): number {
    const taken = new Set<number | null>();
    for (const other of stops.values()) if (stands(other)) taken.add(other.place);
    return [...BESIDE.keys()].find((place) => !taken.has(place)) ?? 0;
  }

  // Where a place at the door is, in the group's frame.
  const placeAt = (place: number) => new Vector3(wait.x, wait.y + BESIDE[place], wait.z);

  // Whether main's capsules hold a stopped request at the door that stands there still.
  function holdsTheDoor(): boolean {
    const stop = atDoor === null ? undefined : stops.get(atDoor);
    return stop !== undefined && stands(stop);
  }

  // The stopped request that main's capsules hold at the door, which they are about to let go
  // as they take another capsule.
  function letGo(): Stop | null {
    const stop = atDoor === null ? undefined : stops.get(atDoor);
    atDoor = null;
    return stop !== undefined && stands(stop) ? stop : null;
  }

  // A stopped request that main's capsules let go stands at the door again, as it was: its id,
  // its hold and what waits for it go on, in another capsule.
  function standsAgain(stop: Stop): void {
    const old = stop.capsule;
    if (old === null) return;
    const id = ids.get(old);
    capsules.drop(old);
    ids.delete(old);
    stops.delete(old);
    const newest = way.curve;
    way.curve = stop.way;
    // Where it stood: the request that comes has a place of its own.
    const again = capsules.stopped(stop.tone, true, false, placeAt(stop.place ?? 0));
    way.curve = newest;
    stop.capsule = again;
    sent.set(again, (sendings += 1));
    lands(again);
    stops.set(again, stop);
    wears(again, id);
    atDoor = again;
  }

  // The newest request stopped that is still out.
  function newestStop(): Group | undefined {
    forget();
    return [...stops.keys()].at(-1);
  }

  // A request goes back the way it came, or with calm motion is gone: `which` is its capsule,
  // or with none the one held at the door, else one comes back from the door, to where a request
  // of `from` is made.
  function goesBack(
    which: Group | undefined,
    tone: Request['tone'],
    id: string | undefined,
    from?: ToolId,
  ): void {
    if (which !== undefined) release(which);
    else atDoor = null;
    if (calm()) capsules.drop(which);
    // One that comes back from the door takes a capsule: none, if all three stand there.
    else if (which !== undefined || makesRoom()) {
      way.curve = flight(start(from));
      const back = capsules.returns(tone, which);
      if (back !== null) {
        if (which === undefined) sent.set(back, (sendings += 1));
        lands(back);
        wears(back, id);
      }
    }
    nextStands();
  }

  // The capsule out that wears `id`.
  function wearing(id: string): Group | null {
    forget();
    for (const [capsule, worn] of ids) if (worn === id) return capsule as Group;
    return null;
  }

  // The capsule wears `id`, or none. One id is one capsule's: an older capsule that wore it
  // flies on without it.
  function wears(capsule: Group, id: string | undefined): void {
    if (id === undefined) {
      ids.delete(capsule);
      return;
    }
    for (const [other, worn] of ids) if (worn === id) ids.delete(other);
    ids.set(capsule, id);
  }

  return {
    group,
    send({ outcome, tone, id, from }, how = {}) {
      if (outcome === 'returns') {
        // The one that wears its id, or with no id the newest one stopped. An id that no
        // capsule wears is no request of the room's: nothing comes back for it, and the one
        // held at the door stays.
        const which = id === undefined ? newestStop() : wearing(id);
        // One that waits out of sight is gone with its answer: there is nothing to show.
        if (which === null && decidedUnseen(id)) return;
        if (which === null) return;
        const stop = which === undefined ? undefined : stops.get(which);
        // It has not been seen at the door yet: it goes back once it has held there.
        if (stop !== undefined && !stop.held) stop.back = { tone, id };
        // With no id and none stopped, one comes back from the door to where its request was
        // made.
        else goesBack(which, tone, id, from);
        return;
      }
      const worn = id === undefined ? null : wearing(id);
      const waited = worn !== null && stops.has(worn) ? worn : null;
      // The request that waited at the door for the visitor, let out: it goes out itself, from
      // where it stands, as the door opens, with no tag: the door's stamp on it was its stop's.
      // With calm motion it is simply out. One that waits out of sight is gone with its
      // answer; and where none waits under that id, none goes: no request sets off for a yes.
      if (outcome === 'passes') {
        decidedUnseen(id);
        if (waited !== null) {
          release(waited);
          ids.delete(waited);
          if (calm()) capsules.drop(waited);
          else capsules.passes(tone, waited);
        }
        nextStands();
        return;
      }
      // A request that is at the door already, or on its way there, or waits for its turn
      // there out of sight, told again: in a room drawn at rest again, or as its card comes
      // (director/booth.ts, carded). It is the one request: it stays, the return that waited
      // for its hold's end with it, and what watches this telling is told it arrived and held.
      if (outcome === 'stopped' && (waited !== null || waitsUnseen(id))) {
        const stop = waited === null ? undefined : stops.get(waited);
        if (stop !== undefined) stop.back = null;
        how.watch?.arrived?.();
        how.watch?.held?.();
        return;
      }
      const still = calm() || (outcome === 'stopped' && how.still === true);
      // A stopped request's own place at the door, beside those that stand there or are on
      // their way: its way ends there. One that leaves goes by the door's middle.
      const place = outcome === 'stopped' ? freePlace() : 0;
      // The way of this request, which its capsule keeps: with calm motion too, for one that
      // stands at the door now and goes back once calm motion is off.
      way.curve = flight(start(from), placeAt(place));
      // One that leaves with calm motion is simply out. So is any request while every capsule
      // stands at the door, waiting: it is at its end at once, and one that is stopped waits out
      // of sight for its turn there.
      const room = (still && outcome === 'leaves') || makesRoom();
      if (!room && outcome === 'stopped') stopsUnseen(tone, id, how.watch ?? {});
      // One let out that shows no capsule never gets to the door: the door is told, and does
      // not open for it there (doorway.ts).
      if (!room && outcome === 'leaves') door.leaves(null);
      if (!room || (still && outcome === 'leaves')) {
        nextStands();
        return;
      }
      // Main's capsules let go of the one they hold at the door as they take the next. A
      // request that was stopped there stands there still, for its own return or decision:
      // beside one that flies in, the room stands it there again; and one that stands still
      // at once, with calm motion or in a room drawn at rest, takes its place beside it.
      const beside = outcome === 'stopped' && still && holdsTheDoor();
      const displaced = beside ? null : letGo();
      settingOff = true;
      const capsule =
        outcome === 'leaves'
          ? capsules.leaves(tone)
          : capsules.stopped(tone, still, beside, placeAt(place));
      settingOff = false;
      if (displaced !== null) standsAgain(displaced);
      sent.set(capsule, (sendings += 1));
      wears(capsule, id);
      // A capsule that goes again is no longer the stopped request it stood for.
      if (outcome === 'stopped') {
        stopsAt(capsule, tone, still ? 0 : REACH_MS, how.watch ?? {}, place, beside);
      } else {
        release(capsule);
        // The door opens as this one gets there, and not if its capsule is taken on the way.
        door.leaves(flies(capsule));
      }
      nextStands();
    },
    clear() {
      capsules.clear();
      ids.clear();
      // The room starts over, and is told nothing of what it waited for.
      for (const capsule of [...stops.keys()]) release(capsule, false);
      for (const capsule of [...flying.keys()]) lands(capsule);
      tweens.cancel(retry);
      unseen.length = 0;
      sent.clear();
      atDoor = null;
    },
    update: (now) => capsules.update(now),
    waitsAt: (at) => group.localToWorld(at.copy(wait)),
    each(found) {
      for (const capsule of group.children) {
        if (!capsule.visible) continue;
        const stop = stops.get(capsule as Group);
        const arrived = stop === undefined ? !flying.has(capsule) : stop.arrived;
        found(capsule.getWorldPosition(point), ids.get(capsule), arrived);
      }
    },
  };

  // Where a request sets off: at its tool, if the tool has a place for it, else over the
  // robot's head.
  function start(from: ToolId | undefined): Vector3 {
    const at = from === undefined ? null : parts.originOf(from);
    return at === null ? parts.head() : new Vector3(at.x, at.y, at.z);
  }
}
