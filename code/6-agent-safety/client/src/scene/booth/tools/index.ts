// The tools on the booth room's floor, the scene's tools part (parts.ts), from the demo's design
// mockup 13 and the live page built on it, with GovInfo's lectern and the five tools the Berlin
// demo had, which are this room's own: the twelve a visitor can be given for the agent, each an
// object that stands on its own place (slots.ts), is dragged in and out (toolDrag.ts), and shows
// its call's own result. It carries out the tools' column of the commands (commands.ts):
// - boothSync: the tools the agent has, and whether it is built, after which its tools stay
//   where they are. A tool the state lacks is gone at once, and one it adds stands at once, as
//   new. A tool that stays is left as it stands: with what its results showed, at rest from any
//   call, and still falling in or held by a visitor if it was;
// - arrive: the tools listed drop in, one after another;
// - leave: a tool is taken out in sight, in a puff;
// - ring: the ring on the floor where a tool held over it would stand;
// - use: the tool's own motion while the agent's call to it runs;
// - toolResult: what the call came back with, on the tool;
// - done: the tool named comes to rest, whether or not a result came.
// A command that names a tool the room does not know is passed over.
//
// A press on a tool that stands in the room, while the agent is still being built, is the tool's:
// dragged, it lifts in its place, and off the floor it goes out of sight. The host hears the drag
// start, move and end (PartContext.onDragTool): let go off the floor, the visitor took the tool
// out, and the build's `leave` or its next snapshot says so. A pointer that was lost takes
// nothing out: the tool goes back where it stood.
import { Group, type Object3D, type Raycaster, Vector3 } from 'three';
import type { BoothRoomState, SceneCommand, ToolId, ToolResult } from '../../commands';
import type { Tweens } from '../../engine/tween';
import { disposeTree } from '../../helpers';
import type { PartContext, PartPick, ScenePart } from '../../parts';
import { Particles } from '../../room/particles';
import { GY, TOOL_SLOTS } from '../layout';
import { facingYaw, freeSpot, isTool, standY, TOOL_IDS } from '../slots';
import { buildRing, ringAt, Stand } from '../toolDrag';
import { buildCalendar } from './calendar';
import { buildChart } from './chart';
import { buildCodeLab } from './codelab';
import { buildEasel } from './easel';
import { buildGovInfo } from './govinfo';
import { buildMagnifier } from './magnifier';
import { buildMailbox } from './mailbox';
import { buildOpenLibrary } from './openLibrary';
import { buildTheMet } from './theMet';
import { buildWeather } from './weather';
import { buildWikipedia } from './wikipedia';
import { buildYahooFinance } from './yahooFinance';

// How long after one tool the next arrives.
const ARRIVE_GAP_MS = 250;

// A tool as an object in the room.
export type ToolObject = {
  // The tool, standing on the floor at its own origin, its front toward +z.
  group: Group;
  // Its top middle, in its own frame, where its name stands.
  top: Vector3;
  // The agent's call to the tool starts: its own motion.
  use(): void;
  // What the call came back with, shown on the tool.
  result(r: ToolResult): void;
  // The call is over: what of its use still moves comes to rest. What a result showed stays.
  idle(): void;
  // As it first stood, at once: at rest, with nothing shown on it. A snapshot.
  clear(): void;
  // Moves what moves by itself, and not by the scene's tweens, to `now`, `dt` ms after the last
  // frame (ScenePart.update). True while it still moves.
  update?(now: number, dt: number): boolean;
};

// What the part gives each tool to move and show itself with.
export type ToolKit = {
  tweens: Tweens;
  // Calm motion: a tool shows every change at once, and plays no motion.
  calm(): boolean;
  // Asks for a frame, for a change that comes from outside a command: a picture that came back.
  wake(): void;
  // The room's frame, GY up, which the tools stand in: for what a tool sends across the room.
  room: Object3D;
  // A point given in the frame of `from`, in the room's frame.
  toRoom(from: Object3D, point: Vector3): Vector3;
  // Sparks that jump up from a point given in the frame of `from`. None with calm motion.
  sparkle(from: Object3D, point: Vector3, n: number): void;
};

// A tool and where it stands: `slot` is its place on the floor, turned to face the camera, and
// `at` that place in the room's frame, or null while the tool is not in the room.
type Tool = {
  id: ToolId;
  object: ToolObject;
  slot: Group;
  stand: Stand;
  at: { x: number; z: number } | null;
};

// A press that a tool took: whether it has become a drag, and whether the build has ended it
// since (the tool taken out, or the agent built), after which the pointer moves nothing.
type Hold = { id: ToolId; started: boolean; ended: boolean };

export function createToolsPart(ctx: PartContext): ScenePart {
  const { tweens } = ctx;
  const root = new Group();
  root.position.y = GY;
  ctx.scene.add(root);
  const fx = new Particles(root);
  const ring = buildRing();
  root.add(ring);

  const toRoom = (from: Object3D, point: Vector3): Vector3 => {
    from.updateWorldMatrix(true, false);
    root.updateWorldMatrix(true, false);
    return root.worldToLocal(from.localToWorld(point.clone()));
  };
  const kit: ToolKit = {
    tweens,
    calm: () => ctx.reducedMotion(),
    wake: () => ctx.wake(),
    room: root,
    toRoom,
    sparkle(from, point, n) {
      if (!ctx.reducedMotion()) fx.sparkle(toRoom(from, point), n);
    },
  };

  const BUILD: Record<ToolId, (kit: ToolKit) => ToolObject> = {
    weather: buildWeather,
    govinfo: buildGovInfo,
    web_search: buildMagnifier,
    wikipedia: buildWikipedia,
    open_library: buildOpenLibrary,
    the_met: buildTheMet,
    yahoo_finance: buildYahooFinance,
    chart: buildChart,
    calendar: buildCalendar,
    codelab: buildCodeLab,
    easel: buildEasel,
    email: buildMailbox,
  };
  // Every tool is made with the part, out of sight until the agent has it: the world then gives
  // them their shadows and compiles their shaders before the first frame (world.ts).
  const tool = (id: ToolId): Tool => {
    const object = BUILD[id](kit);
    const slot = new Group();
    slot.visible = false;
    slot.add(object.group);
    root.add(slot);
    // What the pointer finds: the tool a mesh belongs to.
    object.group.traverse((o) => {
      o.userData.tool = id;
    });
    return { id, object, slot, stand: new Stand(object.group, tweens), at: null };
  };
  const tools: Record<ToolId, Tool> = {
    weather: tool('weather'),
    govinfo: tool('govinfo'),
    web_search: tool('web_search'),
    wikipedia: tool('wikipedia'),
    open_library: tool('open_library'),
    the_met: tool('the_met'),
    yahoo_finance: tool('yahoo_finance'),
    chart: tool('chart'),
    calendar: tool('calendar'),
    codelab: tool('codelab'),
    easel: tool('easel'),
    email: tool('email'),
  };

  // The tools in the room, in the order they came; whether the agent is built; the tool the ring
  // was asked for; the press a tool holds; and the tools of an arrival that wait their turn,
  // each with the owner of its wait.
  let placed: ToolId[] = [];
  let built = false;
  let ringFor: ToolId | null = null;
  let held: Hold | null = null;
  const waiting = new Map<ToolId, object>();

  // A tool that waited its turn to arrive waits no more: its wait is off the clock, so that a
  // later arrival's turn for it is the only one it has.
  function unwait(id: ToolId): void {
    const wait = waiting.get(id);
    if (wait === undefined) return;
    tweens.cancel(wait);
    waiting.delete(id);
  }

  // Puts a tool on the floor after those placed before it: on its free spot, facing the camera.
  function place(t: Tool): void {
    const at = freeSpot(t.id, placed);
    placed.push(t.id);
    t.at = at;
    t.slot.position.set(at.x, standY(at.x, at.z), at.z);
    t.slot.rotation.y = facingYaw(at.x, at.z);
  }

  // The tool comes into the room, as new: one that was shrinking away is whole again.
  function bring(id: ToolId): Tool {
    const t = tools[id];
    t.object.clear();
    t.stand.rest();
    place(t);
    t.slot.visible = true;
    return t;
  }

  // The tool is no longer in the room: it has no name, the pointer does not find it, and a
  // visitor's hold on it is over.
  function unlist(t: Tool): void {
    t.at = null;
    placed = placed.filter((id) => id !== t.id);
    if (held !== null && held.id === t.id) held.ended = true;
  }

  // The tool is out of sight, at rest and as new: nothing of it moves, and no picture that was on
  // its way to it is shown.
  function gone(t: Tool): void {
    t.object.clear();
    t.stand.rest();
    t.slot.visible = false;
  }

  // The ring: round a tool that is dragged over the floor; else where the tool it was asked for
  // would stand, or stands; else none.
  function showRing(): void {
    const dragged =
      held !== null && held.started && !held.ended && tools[held.id].slot.visible ? held.id : null;
    const id = dragged ?? ringFor;
    if (id === null) {
      ring.visible = false;
      return;
    }
    ringAt(ring, tools[id].at ?? freeSpot(id, placed), TOOL_SLOTS[id].r);
  }

  // The room as `state` has it. The tools it lacks are gone at once, one that was shrinking away
  // or waiting to arrive among them. The tools it names are in the room, in its order: one that
  // stays is left as it stands, at rest from any call, with what its results showed, its fall
  // and a visitor's hold on it going on; one that waits its turn to arrive comes in its turn; any
  // other stands at once, as new. A built agent's tools are not dragged: a hold on one is over.
  function sync(state: BoothRoomState): void {
    built = state.built;
    const listed = [...new Set(state.tools.filter(isTool))];
    for (const id of TOOL_IDS) {
      if (listed.includes(id)) continue;
      unwait(id);
      const t = tools[id];
      if (t.at === null && !t.slot.visible) continue;
      unlist(t);
      gone(t);
    }
    if (built && held !== null && !held.ended) {
      held.ended = true;
      tools[held.id].slot.visible = true;
      tools[held.id].stand.setDown(true);
    }
    placed = [];
    for (const id of listed) {
      const t = tools[id];
      if (waiting.has(id)) continue;
      if (t.at === null) bring(id);
      else {
        t.object.idle();
        place(t);
      }
    }
    showRing();
  }

  // The dust and the sparks of a tool that touches the floor.
  function landed(t: Tool): void {
    const { x, y, z } = t.slot.position;
    fx.puff(new Vector3(x, y, z), Math.max(0.55, TOOL_SLOTS[t.id].r * 2), 11);
    fx.sparkle(toRoom(t.object.group, t.object.top), 6);
  }

  // The tools listed come in, one after another, each dropping onto its place: those that are
  // not in the room already. One that waited its turn in an earlier arrival takes the turn this
  // one gives it. With calm motion they are simply there.
  function arrive(ids: ToolId[]): void {
    const calm = ctx.reducedMotion();
    const coming = [...new Set(ids.filter(isTool))].filter((id) => tools[id].at === null);
    coming.forEach((id, i) => {
      unwait(id);
      const come = () => {
        const t = bring(id);
        showRing();
        if (!calm) t.stand.drop(() => landed(t));
      };
      if (calm || i === 0) {
        come();
        return;
      }
      // It comes in its turn, unless it is taken out while it waits.
      const wait = {};
      waiting.set(id, wait);
      tweens.after(
        i * ARRIVE_GAP_MS,
        () => {
          waiting.delete(id);
          come();
        },
        wait,
      );
    });
  }

  // A tool is taken out in sight: it is out of the room at once, at rest and as new, so that
  // nothing of a call goes on and no picture on its way to it is shown, and what is left of it
  // shrinks away in a puff of dust. With calm motion, or dragged off the floor and so out of
  // sight already, it is gone at once. One that waited to arrive never comes.
  function leave(id: ToolId): void {
    unwait(id);
    const t = tools[id];
    if (t.at === null) return;
    unlist(t);
    if (ctx.reducedMotion() || !t.slot.visible) gone(t);
    else {
      t.object.clear();
      const { x, y, z } = t.slot.position;
      fx.puff(new Vector3(x, y, z), 0.5, 8);
      t.stand.leave(() => gone(t));
    }
    showRing();
  }

  function apply(c: SceneCommand): void {
    switch (c.kind) {
      case 'boothSync':
        sync(c.state);
        break;
      case 'arrive':
        arrive(c.tools);
        break;
      case 'leave':
        if (isTool(c.tool)) leave(c.tool);
        break;
      case 'ring':
        ringFor = isTool(c.tool) ? c.tool : null;
        showRing();
        break;
      case 'use':
        if (isTool(c.item) && tools[c.item].at !== null) tools[c.item].object.use();
        break;
      case 'done':
        if (isTool(c.item) && tools[c.item].at !== null) tools[c.item].object.idle();
        break;
      case 'toolResult':
        if (isTool(c.tool) && tools[c.tool].at !== null) tools[c.tool].object.result(c.result);
        break;
    }
  }

  // The tool the ray meets first, of those in the room, and how far along the ray: by what of it
  // is in sight, so not by a bubble that is not rising, nor by a tool dragged off the floor.
  function under(ray: Raycaster): { id: ToolId; distance: number } | null {
    const standing = placed.map((id) => tools[id].slot);
    const hit = ray.intersectObjects(standing, true).find(({ object }) => shown(object));
    if (hit === undefined) return null;
    return { id: hit.object.userData.tool as ToolId, distance: hit.distance };
  }

  // Whether o is drawn: it and every group it is in, up to the room's.
  function shown(o: Object3D): boolean {
    for (let at: Object3D | null = o; at !== null && at !== root; at = at.parent) {
      if (!at.visible) return false;
    }
    return true;
  }

  const point = new Vector3();

  return {
    apply,
    update(now, dt) {
      let moving = fx.update(now);
      for (const id of placed) if (tools[id].object.update?.(now, dt)) moving = true;
      return moving;
    },
    // Each tool's name stands over it: not over one that a drag has taken off the floor.
    anchors(into, project) {
      for (const id of placed) {
        const { object, slot } = tools[id];
        if (!slot.visible) continue;
        into.tools[id] = project(object.group.localToWorld(point.copy(object.top)));
      }
    },
    pick(ray): PartPick {
      const found = under(ray);
      return found === null ? null : { kind: 'tool', ...found };
    },
    // A press on a tool, while the agent is still being built.
    grab(x, y) {
      if (built) return false;
      const found = under(ctx.ray(x, y));
      if (found === null) return false;
      held = { id: found.id, started: false, ended: false };
      return true;
    },
    // The tool lifts in its place as the drag starts, with the ring round it; off the floor it
    // goes out of sight, and the host's own picture of it follows the pointer.
    drag(x, y) {
      if (held === null || held.ended) return;
      const t = tools[held.id];
      const onFloor = ctx.floorAt(x, y) !== null;
      const phase = held.started ? 'move' : 'start';
      if (!held.started) {
        held.started = true;
        t.stand.lift(ctx.reducedMotion());
      }
      t.slot.visible = onFloor;
      showRing();
      ctx.onDragTool(held.id, phase, onFloor);
    },
    // Let go over the floor, the tool settles back; let go off it, the visitor took it out, and
    // it stands again until the build says it is gone. A pointer that was lost, cancelled or
    // taken away with the look, puts the tool back where it stood, wherever it was last. That,
    // and a drag that the build ended, take nothing out. A tap moves nothing.
    release(x, y, lost) {
      const hold = held;
      held = null;
      if (hold === null) return;
      showRing();
      if (!hold.started) return;
      const out = !lost && !hold.ended && ctx.floorAt(x, y) === null;
      if (!hold.ended) {
        tools[hold.id].slot.visible = true;
        tools[hold.id].stand.setDown(out || ctx.reducedMotion());
      }
      ctx.onDragTool(hold.id, 'end', !out);
    },
    // The tools have no glass of their own: nothing to change.
    setQuality() {},
    settle() {
      fx.clear();
    },
    dispose() {
      for (const id of [...waiting.keys()]) unwait(id);
      for (const id of TOOL_IDS) {
        tools[id].object.clear();
        tools[id].stand.rest();
      }
      fx.clear();
      disposeTree(root);
      ctx.scene.remove(root);
    },
  };
}
