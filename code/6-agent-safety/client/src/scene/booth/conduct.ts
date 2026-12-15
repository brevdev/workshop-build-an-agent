// The robot's conduct in the booth room: main's robot (robot/robot.ts), its walks, kept readable
// by its queue (robot/walk.ts), what it does at what the agent uses, its moods, its beam as it is
// given a brain, and the to-do page it holds up (todoPage.ts). The walking, the dwell at a spot
// and the step back are as main's room had them. And its sleep: with the sandbox alone round it
// the agent cannot reach its model, so the robot sleeps on the floor of its rug, z's rising from
// its head (zs.ts), until the inference policy wakes it. Asleep it walks nowhere and uses
// nothing, and a turn only stirs it.
import { type Group, type Object3D, Vector3 } from 'three';
import type { BoothSpot, Spot } from '../commands';
import type { Tweens } from '../engine/tween';
import { type Mood, type Pose, Robot, type Slumber } from '../robot/robot';
import {
  arrive,
  DWELL_MS,
  IDLE,
  leave,
  nextSpot,
  queueWalk,
  resume,
  type WalkQueue,
} from '../robot/walk';
import { brainSpark, type Particles } from '../room/particles';
import { type Cabinets, CABINET_TOP } from './cabinets';
import { type Desk, DESK_TOP, TYPE_MS } from './desk';
import type { Shown } from './face';
import { CAM, CASE, DOOR, FLOOR, ROBOT_HOME, TOOL_SLOTS } from './layout';
import { REACH_MS } from './reach';
import { freeSpot } from './slots';
import { type Floor, isBooth, type Point, routeFor, standFor } from './spots';
import { buildTodoPage } from './todoPage';
import { buildZs } from './zs';

// How the robot holds its arms at what the agent uses, standing by it: both hands for the notes
// cabinet's drawer and the Code lab's bench, one for the other tools. At the desk it types, while
// the command types out on the screen.
function poseAt(spot: BoothSpot): Pose | null {
  if (spot === 'notes' || spot === 'codelab') return 'reach2';
  return spot in TOOL_SLOTS ? 'reach' : null;
}

// A brain given to the robot: how many sparks burst round its head, in the brain's color, and
// where from, as measured from the top of its antenna (Robot.headTop): down at the top of its
// face, and a little ahead of it, the way the robot faces.
export const BRAIN_SPARKS = 14;
const SPARKS_FROM = { down: 0.39, ahead: 0.4 };

// How high over the floor the robot looks at a tool.
const TOOL_EYE = 0.9;
// The door's middle, which the robot looks at from its spot there.
const DOOR_MIDDLE = new Vector3(CASE.w / 2, CASE.y + DOOR.cy, DOOR.z);
// Where the camera stands at home, on the floor plan: the robot turns to it to hold up a page.
const CAMERA_AT = {
  x: CAM.target[0] + CAM.dist * Math.cos(CAM.el) * Math.sin(CAM.az),
  z: CAM.target[2] + CAM.dist * Math.cos(CAM.el) * Math.cos(CAM.az),
};
// The notes cabinet's drawer shuts this long after the agent has read in it.
const DRAWER_SHUTS_AFTER = 1600;
// How far from its home the robot may stand and still lie down where it is: further off, it
// walks home first, where it lies clear of everything.
const AT_HOME = 0.05;
// How far under the point over its head (Robot.headTop) its z's leave it.
const ZS_UNDER = 0.12;
// Stirred for a request that rides to the door, the robot sinks back this long after the
// request is due there, if no stop was shown for it: a request whose capsule went meanwhile
// never says that it arrived (requests.ts).
const SINKS_AFTER = 400;

// What a command at the desk came back with, for its screen: its first three lines of its own,
// each DESK_LINE characters at most, and whether it was refused, by its first.
const DESK_LINE = 96;
function deskResult(result: string | null): { lines: string[]; bad: boolean } {
  const own = (result ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && !/^\[Command (succeeded|failed)/.test(line));
  const cut = (line: string) =>
    line.length > DESK_LINE ? `${line.slice(0, DESK_LINE - 1).trimEnd()}…` : line;
  return {
    lines: own.slice(0, 3).map(cut),
    bad: /permission denied|forbidden|not found|no such file|failed|error/i.test(own[0] ?? ''),
  };
}

export type Conduct = {
  robot: Robot;
  walk(to: BoothSpot): void;
  // The agent uses what is at a spot, the desk with the command it runs, and is done with it,
  // the desk with what came back.
  use(spot: BoothSpot, line: string | null): void;
  done(spot: BoothSpot, result: string | null): void;
  // A mood the room shows, and how it comes to be shown (face.ts, Shown): set by the director,
  // shown again as a stop's face goes, or the stop of a request that set off while the robot
  // slept. Asleep, the robot only stirs at a turn's start, and sinks back at its end; or, where
  // the turn's stopped request still rides to the door (`riding`), as that request is stopped
  // there. The stop of a request of its sleep is nothing to a robot that is up, or getting up.
  mood(next: Mood, how?: Shown, riding?: boolean): void;
  // A brain given to the robot: it shows, if it did not yet, and beams, in a burst of sparks in
  // the colors of the brains that came.
  brainIn(colors: string[]): void;
  // The to-do page, held up beside the robot, with the file's own lines.
  todo(lines: string[]): void;
  // The robot shows once a brain is in, and not before: by whether its models have a home.
  show(shown: boolean): void;
  // The agent cannot reach its model: the robot goes to sleep on the floor at its home, where
  // it walks first if it stands elsewhere; `atOnce` as a snapshot has it. And it can again: the
  // robot wakes, gets up and stretches, and what a turn asked of it meanwhile happens once it
  // stands; `atOnce`, it stands awake.
  sleep(atOnce: boolean): void;
  wake(atOnce: boolean): void;
  // Whether it sleeps: asleep from the moment it is sent to sleep, waking until it stands.
  slumber(): Slumber;
  // The point just over the robot's head, in the room's frame.
  overHead(): Vector3;
  // Home, idle, with nothing in use and no page held up, shown or not, awake or asleep, at
  // once: a snapshot.
  reset(shown: boolean, asleep?: boolean): void;
  update(now: number, dt: number): boolean;
  settle(): void;
  // Everything of the robot's that moves, stopped where it is.
  stop(): void;
};

export type ConductParts = {
  tweens: Tweens;
  // Calm motion: the robot glides, does not type, and bursts no sparks.
  calm: () => boolean;
  // The room's group, which the robot and its page stand in, and the frame `fx` draws in.
  root: Group;
  fx: Particles;
  desk: Desk;
  cabinets: Cabinets;
  // What of the room changes where the robot can stand, and stands in the way of its walks.
  room: () => Floor;
};

export function createConduct(parts: ConductParts): Conduct {
  const { tweens, calm, root, fx, desk, cabinets } = parts;
  const clock = () => performance.now();
  const robot = new Robot(tweens, calm);
  const page = buildTodoPage(tweens, calm);
  const zs = buildZs(tweens, calm);
  root.add(robot.root, page.sprite, zs.group);

  // The robot's walks, and its own move, a step back, during which it walks nowhere; and whether
  // the spot it last set off for has a place for it to stand at: with none, a cabinet outside
  // the glass or a tool with no clear place round it, it is there where it stands.
  let queue: WalkQueue = IDLE;
  let busy = false;
  let atStand = false;
  // The spot whose call still runs; and what the agent started at a spot the robot is still on
  // its way to, which starts as the robot gets there.
  let inUse: BoothSpot | null = null;
  let pending: { spot: BoothSpot; line: string | null } | null = null;
  // Whether it sleeps: asleep from the moment it is sent to sleep, on its way home to lie down
  // too, and waking until it stands. Whether a turn that began in its sleep has not ended,
  // which it then wakes thinking of. And what was asked of it while it got up, in the order it
  // came, which happens once it stands.
  let slumber: Slumber = 'awake';
  let inTurn = false;
  let asked: (() => void)[] = [];
  // The owners of the wait at a spot before the robot walks on, of its typing at the desk, and
  // of the wait before the notes cabinet's drawer shuts.
  const dwell = {};
  const typing = {};
  const shutting = {};
  // The owner of the wait, while it is stirred for a request on its way, to sink back.
  const sinking = {};

  const overHead = () => root.worldToLocal(robot.headTop(new Vector3()));

  // A point of an object's own frame, in the room's.
  function inRoom(group: Object3D, p: Vector3): Vector3 {
    group.updateWorldMatrix(true, false);
    return root.worldToLocal(group.localToWorld(p.clone()));
  }

  // What the robot looks at from a spot, in the room's frame; null at home, for the audience.
  function sightOf(spot: BoothSpot): Vector3 | null {
    if (spot === 'home') return null;
    if (spot === 'door') return DOOR_MIDDLE;
    if (spot === 'desk') return inRoom(desk.group, DESK_TOP);
    if (spot === 'notes') return inRoom(cabinets.notes, CABINET_TOP);
    if (spot === 'records') return inRoom(cabinets.records, CABINET_TOP);
    // A tool, where the tools part stands it.
    const at = freeSpot(spot, [...parts.room().tools]);
    return new Vector3(at.x, FLOOR + TOOL_EYE, at.z);
  }

  // Where the robot stands, arrived and still; null while it is on its way or busy.
  function standingAt(): Spot | null {
    return !busy && queue.arrivedAt !== null ? queue.current : null;
  }

  function onTheWay(): boolean {
    return queue.current !== null && queue.arrivedAt === null;
  }

  function headingTo(spot: Spot): boolean {
    return (queue.current === spot && queue.arrivedAt === null) || queue.waiting === spot;
  }

  // Walks the legs of a way in turn, turning at the end of each to the next, and at the last to
  // `face`, where it has arrived: `there` is called.
  function walkBy(legs: Point[], face: number, there: () => void = arrived): void {
    const [to, ...rest] = legs;
    if (rest.length === 0) {
      robot.walkTo(to.x, to.z, face, () => there());
      return;
    }
    const onward = Math.atan2(rest[0].x - to.x, rest[0].z - to.z);
    robot.walkTo(to.x, to.z, onward, () => walkBy(rest, face, there));
  }

  // Moves the robot on, if it may: to the walk that waits, once it is free and has held its spot
  // for the dwell, round what stands in its way (spots.ts). A wait books a tween, which wakes
  // the frames when it ends.
  function pump(at = clock()): void {
    if (busy) return;
    const step = nextSpot(queue, at);
    queue = step.q;
    if (step.go !== null && isBooth(step.go)) {
      const room = parts.room();
      const stand = standFor(step.go, room);
      atStand = stand !== null;
      if (stand === null) arrived();
      else walkBy(routeFor(robot.root.position, stand, room), stand.face);
      return;
    }
    if (queue.waiting !== null && queue.arrivedAt !== null) {
      const due = queue.arrivedAt + DWELL_MS;
      tweens.cancel(dwell);
      tweens.after(Math.max(0, due - clock()), () => pump(Math.max(clock(), due)), dwell);
    }
  }

  function arrived(): void {
    queue = arrive(queue, clock());
    workHere();
    pump();
  }

  // The robot's own move, and a dwell after it so that it is seen, during which it walks nowhere.
  // It takes the robot off its spot as it starts: a walk there walks back. Once over, the robot
  // walks on to the walk that waits, or back to the spot whose call still runs.
  function move(run: (done: () => void) => void): void {
    busy = true;
    queue = leave(queue);
    tweens.cancel(dwell);
    run(() => {
      tweens.after(
        DWELL_MS,
        () => {
          busy = false;
          queue = resume(queue, inUse);
          pump();
        },
        dwell,
      );
    });
  }

  // The robot, at the spot of what the agent uses, turns to it, and reaches for it if it stands
  // by it: from elsewhere it only looks.
  function reach(spot: BoothSpot): void {
    robot.look = sightOf(spot);
    robot.pose = atStand ? poseAt(spot) : null;
  }

  // What the agent uses starts its own part: the desk types its command, with the robot typing
  // if it is there, though not with calm motion, and the notes cabinet's top drawer slides out.
  function begin(spot: BoothSpot, line: string | null, robotThere: boolean): void {
    if (spot === 'desk' && line !== null) {
      desk.screen.run(line);
      if (robotThere && !calm()) {
        robot.pose = 'type';
        tweens.cancel(typing);
        tweens.after(
          TYPE_MS,
          () => {
            if (robot.pose === 'type') robot.pose = null;
          },
          typing,
        );
      }
    }
    if (spot === 'notes' && cabinets.inside()) {
      tweens.cancel(shutting);
      cabinets.drawer(true, true);
    }
  }

  // What waited for the robot starts without it: it never got there.
  function flush(): void {
    if (pending === null) return;
    const { spot, line } = pending;
    pending = null;
    begin(spot, line, false);
  }

  // At its spot, the robot turns to what it came for, and what waited for it there starts.
  function workHere(): void {
    const at = standingAt();
    if (at === null || !isBooth(at)) return;
    if (at === inUse) reach(at);
    if (pending !== null && pending.spot === at) {
      const { line } = pending;
      pending = null;
      begin(at, line, true);
    }
  }

  function stop(): void {
    for (const owner of [dwell, typing, shutting, sinking]) tweens.cancel(owner);
    robot.stop();
    page.hide(false);
    zs.hush();
    asked = [];
  }

  // Its z's rise while it lies asleep, in sight and not stirred; else none shows.
  function breathe(): void {
    if (!robot.root.visible || !robot.lying()) {
      zs.hush();
      return;
    }
    const over = overHead();
    over.y -= ZS_UNDER;
    zs.breathe(over);
  }

  // It stands, awake: it thinks, if a turn stirred it and has not ended; and what was asked of
  // it while it got up happens now, in the order it came.
  function stood(): void {
    slumber = 'awake';
    if (inTurn) robot.setMood('thinking');
    inTurn = false;
    const waited = asked;
    asked = [];
    for (const each of waited) each();
  }

  const conduct: Conduct = {
    robot,
    walk(to) {
      if (slumber === 'waking') {
        asked.push(() => conduct.walk(to));
        return;
      }
      // Home is where a run ends: nothing is in use any more.
      if (to === 'home') {
        flush();
        inUse = null;
      }
      // Asleep, it walks nowhere.
      if (slumber === 'asleep') return;
      queue = queueWalk(queue, to);
      pump();
    },
    use(spot, line) {
      if (slumber === 'waking') {
        asked.push(() => conduct.use(spot, line));
        return;
      }
      flush();
      // A page still held up goes, as the agent turns to its next tool.
      page.hide(true);
      inUse = spot;
      // Asleep, it reaches for nothing: what the agent uses starts without it.
      if (slumber === 'asleep') {
        begin(spot, line, false);
        return;
      }
      if (standingAt() === spot) {
        reach(spot);
        begin(spot, line, true);
        return;
      }
      if (robot.pose !== null) robot.pose = null;
      // On its way there, the robot starts it as it arrives; else it starts without the robot.
      if (headingTo(spot)) pending = { spot, line };
      else begin(spot, line, false);
    },
    done(spot, result) {
      if (slumber === 'waking') {
        asked.push(() => conduct.done(spot, result));
        return;
      }
      if (pending !== null && pending.spot === spot) flush();
      if (spot === inUse) {
        // Its head and its hands are free again.
        inUse = null;
        robot.look = null;
        if (robot.pose !== null && robot.pose !== 'type') robot.pose = null;
      }
      if (spot === 'desk') {
        const { lines, bad } = deskResult(result);
        desk.screen.out(lines, bad);
        tweens.cancel(typing);
        if (robot.pose === 'type') robot.pose = null;
      }
      if (spot === 'notes') {
        tweens.cancel(shutting);
        tweens.after(DRAWER_SHUTS_AFTER, () => cabinets.drawer(false, true), shutting);
      }
    },
    mood(next, how = 'set', riding = false) {
      // What it asked for in its sleep was stopped: once it is up, or getting up, that is no
      // face of its own, with no red eyes and no step back.
      if (how === 'slept' && slumber !== 'asleep') return;
      if (slumber === 'waking') {
        asked.push(() => conduct.mood(next, how));
        return;
      }
      // Asleep, it only stirs as a turn starts, and sinks back as the turn ends or is stopped:
      // no red eyes, no step back, no hop. A stop's face that goes does not stir it again.
      if (slumber === 'asleep') {
        if (next === 'thinking' && how === 'again') return;
        inTurn = next === 'thinking';
        tweens.cancel(sinking);
        // A turn may end in the breath it began in, its request still on its way to the door:
        // the robot stays stirred until the request is stopped there, which is shown as a
        // stop, or failing that until the ride's time is up.
        if (riding && next !== 'thinking' && next !== 'stopped') {
          tweens.after(REACH_MS + SINKS_AFTER, () => robot.stir(false), sinking);
          return;
        }
        robot.stir(inTurn);
        return;
      }
      robot.setMood(next);
      // It steps back as it stops, if it stands still with nowhere to go; on its way, the red
      // eyes say it.
      if (next === 'stopped' && !busy && !onTheWay() && queue.waiting === null) {
        move((then) => robot.stepBack(then));
      }
    },
    brainIn(colors) {
      robot.root.visible = true;
      // Asleep, or getting up, it does not beam.
      if (slumber !== 'awake') return;
      robot.brainIn();
      // With calm motion only its eyes beam.
      if (calm()) return;
      const face = robot.root.rotation.y;
      const from = overHead();
      from.x += Math.sin(face) * SPARKS_FROM.ahead;
      from.y -= SPARKS_FROM.down;
      from.z += Math.cos(face) * SPARKS_FROM.ahead;
      colors.forEach((color, i) => {
        const share =
          Math.floor((BRAIN_SPARKS * (i + 1)) / colors.length) -
          Math.floor((BRAIN_SPARKS * i) / colors.length);
        fx.sparkle(from, share, brainSpark(color));
      });
    },
    todo(lines) {
      page.follow(robot.root.position);
      page.show(lines);
      // The robot turns to whoever looks, a little past them, to hold the page up to them: not
      // in its sleep.
      if (calm() || busy || onTheWay() || slumber !== 'awake') return;
      const { x, z } = robot.root.position;
      robot.turnTo(Math.atan2(CAMERA_AT.x - x, CAMERA_AT.z - z) - 0.25, 400);
    },
    show(shown) {
      robot.root.visible = shown;
    },
    sleep(atOnce) {
      if (slumber === 'asleep') return;
      // Whatever it was at ends: it walks nowhere, and holds nothing.
      for (const owner of [dwell, typing]) tweens.cancel(owner);
      flush();
      queue = IDLE;
      busy = false;
      atStand = false;
      asked = [];
      inTurn = false;
      tweens.cancel(sinking);
      slumber = 'asleep';
      robot.pose = null;
      robot.look = null;
      const { x, z } = robot.root.position;
      const away = Math.hypot(x - ROBOT_HOME.x, z - ROBOT_HOME.z) > AT_HOME;
      if (atOnce || calm()) {
        robot.placeAt(ROBOT_HOME.x, ROBOT_HOME.z, ROBOT_HOME.yaw);
        robot.lieDown(true);
      } else if (away) {
        // It walks home first, round what stands in its way, and lies down there.
        robot.stopMoving();
        const home = { x: ROBOT_HOME.x, z: ROBOT_HOME.z };
        walkBy(routeFor(robot.root.position, home, parts.room()), ROBOT_HOME.yaw, () =>
          robot.lieDown(),
        );
      } else {
        robot.lieDown();
        robot.turnTo(ROBOT_HOME.yaw, 320);
      }
      breathe();
    },
    wake(atOnce) {
      if (slumber === 'awake' || (slumber === 'waking' && !atOnce)) return;
      zs.hush();
      tweens.cancel(sinking);
      // On its way home to lie down still, it stops where it is.
      robot.stopMoving();
      slumber = 'waking';
      robot.getUp(stood, atOnce);
    },
    slumber: () => slumber,
    overHead,
    reset(shown, asleep = false) {
      stop();
      queue = IDLE;
      busy = false;
      atStand = false;
      inUse = null;
      pending = null;
      inTurn = false;
      slumber = asleep ? 'asleep' : 'awake';
      cabinets.drawer(false, false);
      robot.root.visible = shown;
      robot.setMood('idle');
      robot.placeAt(ROBOT_HOME.x, ROBOT_HOME.z, ROBOT_HOME.yaw);
      if (asleep) robot.lieDown(true);
      breathe();
    },
    update(now, dt) {
      const moving = robot.root.visible && robot.update(now, dt);
      if (page.sprite.visible) page.follow(robot.root.position);
      breathe();
      return moving;
    },
    settle: () => robot.settle(),
    stop,
  };
  return conduct;
}
