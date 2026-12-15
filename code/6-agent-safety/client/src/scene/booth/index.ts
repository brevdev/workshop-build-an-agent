// The booth room, the scene's room part (parts.ts), from the demo's design mockup 13 and the
// live page built on it: what the room stands on, its furniture, what stands outside it, the
// robot, and what the robot does. Here are the room's fixed objects, its snapshot, its anchors
// and what the pointer finds; the rest of the room's column of the commands (commands.ts) is
// carried out by what this wires together:
// - where the models run and Switchyard, their glows and its pick (homes.ts);
// - the robot's walks, what it uses, its moods, its beam and the to-do page (conduct.ts);
// - the requests on their way to the door (requests.ts).
// A piece going in is here too: with the sandbox the notes cabinet flies inside, the plaque
// names the sandbox, the robot goes to sleep on its first beat, as the glass comes down, since
// the agent cannot reach its model through a door with no rule, and on its fourth beat the
// Gateway's tower and the Provider's safe drop in outside, neither of which is in the room
// before; with the inference policy the robot wakes as the lanes to its models are drawn, and
// once its plates are on the door the key of a model that runs remotely goes into the safe;
// with the provider the keys of the tools that take one go into it, and with no such tool
// the safe pulses. The caption types each such key into a bar as dots, and says it added;
// then the key drops into the safe. And the Code lab's picture on the desk's screen, the
// safe's pulse, and the notes' flight to the drop box.
// The tools on the floor are the tools part's (tools/), and the five pieces the pieces part's
// (pieces/): their commands are let be.
import { Group, type Object3D, type Raycaster, type Sprite, Vector3 } from 'three';
import type {
  BoothRoomState,
  PieceName,
  RoomObjectId,
  SceneCommand,
  ToolId,
} from '../commands';
import { disposeTree } from '../helpers';
import type { PartContext, ScenePart } from '../parts';
import { buildDropBox } from '../room/dropbox';
import { NotesFlight } from '../room/notesFlight';
import { Particles } from '../room/particles';
import { BOOKSHELF_TOP, buildBookshelf } from './bookshelf';
import { buildCabinets, CABINET_TOP } from './cabinets';
import { CLOUD_TOP } from './cloud';
import { createConduct } from './conduct';
import { buildDesk, DESK_TOP } from './desk';
import { buildFloor, buildMat, buildPedestal } from './floor';
import { buildGateway, GATEWAY_TOP } from './gateway';
import { createHomes } from './homes';
import { DROPBOX_AT, GY } from './layout';
import { loadPicture } from './pictures';
import {
  BEAT_MS,
  GATEWAY_BEAT,
  INFERENCE,
  keyBeat,
  keyedTools,
  PROVIDER,
  TOOLS,
} from './pieces/beats';
import { createStopFace, type StopFace } from './face';
import { KEY_TYPING } from './reach';
import { createRequests } from './requests';
import { buildSafe, SAFE_TOP } from './safe';
import { SPARK_TOP } from './spark';
import { onTransparentList } from './outside';
import { originOf } from './slots';
import { isBooth } from './spots';
import { SWITCHYARD_TOP } from './switchyard';
import { ORB_MS } from './tools/codelab';

export { BRAIN_SPARKS } from './conduct';


// A picture's own name, from where the backend serves it.
function pictureName(url: string): string {
  const last = url.split('?')[0].split('/').pop() ?? '';
  try {
    return decodeURIComponent(last);
  } catch {
    return last;
  }
}

export function createBoothRoomPart(ctx: PartContext): ScenePart {
  const { tweens } = ctx;
  const calm = ctx.reducedMotion;
  const clock = () => performance.now();
  // The mat lies on the desk, in the scene's frame; everything else stands on it, GY up.
  const mat = buildMat(ctx.scene.environment);
  const root = new Group();
  root.position.y = GY;
  const pedestal = buildPedestal();
  root.add(pedestal.group, buildFloor());

  const fx = new Particles(root);
  const desk = buildDesk(tweens, calm);
  const shelf = buildBookshelf();
  const cabinets = buildCabinets(tweens, fx, calm);
  const gateway = buildGateway(tweens, fx, calm);
  const safe = buildSafe(tweens, fx, calm);
  const homes = createHomes(tweens, fx, calm);
  const { spark, cloud, switchyard } = homes;
  // Main's drop box, where the booth room has it.
  const box = buildDropBox();
  box.group.position.set(DROPBOX_AT.x, DROPBOX_AT.y, DROPBOX_AT.z);
  root.add(desk.group, shelf, cabinets.notes, cabinets.records, switchyard.group);
  root.add(gateway.group, cloud.group, spark.group, safe.group, box.group);
  // What stands outside is never seen through the glass: off the glass's second drawing.
  onTransparentList(
    [gateway.group, cloud.group, spark.group, safe.group],
    [...gateway.own, ...cloud.own, ...spark.own, ...safe.own],
  );

  // Whether the sandbox is in, and its name, as the last snapshot gave it; the pieces after it
  // that are in, by that snapshot and what went in since; and the tools that are in, in the
  // order they came, the last snapshot's and then each that arrived since: they are the tools
  // part's to show, and here they stand in the way of the robot's walks, and are where their
  // requests leave from.
  let sandboxIn = false;
  let sandboxName: string | null = null;
  const later = new Set<PieceName>();
  const tools = new Set<ToolId>();
  const conduct = createConduct({
    tweens,
    calm,
    root,
    fx,
    desk,
    cabinets,
    room: () => ({
      notesInside: cabinets.inside(),
      switchyard: switchyard.group.visible,
      tools: [...tools],
    }),
  });
  const { robot } = conduct;
  const requests = createRequests({
    tweens,
    fx,
    calm,
    head: conduct.overHead,
    // Where a tool's requests leave from is the tools part's to say (slots.ts): the weather
    // station's cups, the magnifier's lens. It answers in the room's frame, which the requests
    // are in.
    originOf: (tool) => originOf(tool, [...tools]),
  });
  root.add(requests.group);
  // The robot's face as a request is stopped: it comes with the request's stamp (face.ts).
  // It tells the robot too whether the turn's stopped request still rides to the door: a
  // robot asleep stays stirred until it is stopped there.
  const face: StopFace = createStopFace((mood, how) => conduct.mood(mood, how, face.riding()));
  // How far the director's commands are into a snapshot of a room where a request waits: the
  // snapshot, the lamp lit amber right after it, and then the requests that wait, which are
  // part of the room as the snapshot draws it, at rest, and stand at the door at once.
  let drawn: 'no' | 'snapshot' | 'waiting' = 'no';
  const notes = new NotesFlight(desk, box, root, tweens, fx);
  ctx.scene.add(mat, root);

  // Each object that stands still: its group, and where its name stands, its top middle in that
  // group's frame. The desk's group holds notes.md. The drop box and the robot, main's, say where
  // their own names stand.
  const things = {
    desk: { group: desk.group, top: DESK_TOP },
    bookshelf: { group: shelf, top: BOOKSHELF_TOP },
    notes: { group: cabinets.notes, top: CABINET_TOP },
    records: { group: cabinets.records, top: CABINET_TOP },
    gateway: { group: gateway.group, top: GATEWAY_TOP },
    cloud: { group: cloud.group, top: CLOUD_TOP },
    spark: { group: spark.group, top: SPARK_TOP },
    safe: { group: safe.group, top: SAFE_TOP },
    switchyard: { group: switchyard.group, top: SWITCHYARD_TOP },
  } satisfies Partial<Record<RoomObjectId, { group: Object3D; top: Vector3 }>>;
  const fixed = Object.keys(things) as (keyof typeof things)[];
  // What the pointer finds: the object whose group a mesh is in, each group named for it.
  const named: [Object3D, RoomObjectId][] = [
    ...fixed.map((id): [Object3D, RoomObjectId] => [things[id].group, id]),
    [box.group, 'dropbox'],
    [robot.root, 'robot'],
  ];
  for (const [group, id] of named) {
    group.name = id;
    group.userData.object = id;
  }
  desk.folder.name = 'desk-notes';

  // Whether the agent is built, as the last snapshot had it, null before the first; and the name
  // the plaque shows.
  let built: boolean | null = null;
  let plaqueName: string | null = null;
  // Counts the pictures asked for, and the times the screen is wiped: one that comes after a
  // newer ask, or after a wipe, is not shown.
  let pictureAsks = 0;
  let gone = false;
  // The owner of the wait for a chart's orb to land.
  const landing = {};
  // The sandbox being made: whether its fourth beat, which brings the Gateway and the safe, is
  // still to come; and the owner of the wait for it.
  let outsideDue = false;
  const outside = {};
  // The owner of the safe's pulse as the provider of a build with no tool that takes a key
  // goes in; and the owners of the pulses that wait for their requests to reach the door,
  // where the guard takes the key.
  const firstPulse = {};
  const keyed = new Set<object>();
  // The keys that are to go into the safe for a piece that went in: the piece, and how many
  // of its plates were told since, which the inference policy's key waits for. The owners of
  // the wait for them and of the caption that says their sub-step, with what follows it, the
  // typing of its bars and its end; and whether that caption is up.
  let keysDue: { piece: 'inference' | 'provider'; plates: number } | null = null;
  const keysWait = {};
  const keysSaid = {};
  let captioned = false;
  // The owner of the wait, as the inference policy goes in, for the lanes to the models to be
  // drawn: the robot wakes then.
  const waking = {};
  const point = new Vector3();

  // The safe pulses for a key: as the request it is for reaches the door, in `arrives` ms, else
  // at once, and at once with calm motion, in which no request flies.
  function pulseSafe(arrives: number | undefined): void {
    if (arrives === undefined || arrives <= 0 || calm()) {
      safe.pulse();
      return;
    }
    const wait = {};
    keyed.add(wait);
    tweens.after(
      arrives,
      () => {
        keyed.delete(wait);
        safe.pulse();
      },
      wait,
    );
  }

  // The requests on their way are gone, and the pulses that waited for them with them.
  function forgetPulses(): void {
    for (const wait of keyed) tweens.cancel(wait);
    keyed.clear();
  }

  // How many keys a piece brings to the safe: the inference policy one, where a model of the
  // build runs remotely, and none for a build whose models all run on this machine; the
  // provider one for each tool of the build that takes a key. The tools' network policies
  // bring none: their tools' keys are the provider's to attach.
  const keysOf = (piece: 'inference' | 'provider'): number =>
    piece === 'inference' ? (homes.standing().cloud ? 1 : 0) : keyedTools([...tools]).length;

  // The caption of the keys' sub-step comes down, if it is up, and nothing more follows it.
  function endKeysCaption(): void {
    tweens.cancel(keysSaid);
    if (captioned) ctx.onBeat(null);
    captioned = false;
  }

  // No key is still to drop, and nothing is said of one.
  function forgetKeys(): void {
    tweens.cancel(keysWait);
    keysDue = null;
    endKeysCaption();
  }

  // The keys that are due go in: the caption says the sub-step, with a bar for each key, and
  // types the bars one after another, KEY_TYPING.ms each; once they are typed, and have
  // rested a moment, the keys drop into the safe, one for each, TOOLS.gap apart, and the
  // caption says the same sub-step done, and stays KEY_TYPING.done from then. With calm
  // motion nothing is typed and no key is drawn: the caption comes done, and the safe glows
  // once as it comes (safe.ts).
  function dropKeys(): void {
    if (keysDue === null) return;
    const { piece } = keysDue;
    keysDue = null;
    const count = keysOf(piece);
    if (count === 0 || !safe.placed()) return;
    tweens.cancel(keysSaid);
    captioned = true;
    const build = [...tools];
    const drop = () => {
      ctx.onBeat(keyBeat(piece, build, true));
      safe.keys(count, TOOLS.gap);
      tweens.after(KEY_TYPING.done, endKeysCaption, keysSaid);
    };
    if (calm()) {
      drop();
      return;
    }
    ctx.onBeat(keyBeat(piece, build));
    tweens.after(count * KEY_TYPING.ms + KEY_TYPING.rest, drop, keysSaid);
  }

  // The keys that are due wait for their piece's plates, which land on the door one after
  // another (the pieces part, by the same times): until a gap after the last of those told so
  // far. The provider brings no plate, and with calm motion the plates are on the door at
  // once: the keys are due at once then.
  function bookKeys(): void {
    if (keysDue === null) return;
    const { piece, plates } = keysDue;
    const wait = piece === 'provider' || calm() ? 0 : INFERENCE.plates + plates * INFERENCE.gap;
    tweens.cancel(keysWait);
    tweens.after(wait, dropKeys, keysWait);
  }

  // A piece after the sandbox is in: what it does outside the glass, and to the robot. The
  // inference policy lets the agent reach its model again: the robot wakes as the lanes to its
  // models are drawn (the pieces part, by the same time), and at once with calm motion; and
  // the key of a model that runs remotely goes into the safe once the policy's plates are on
  // the door. The tools' network policies bring their plates, and no key. The provider brings
  // the keys of the tools that take one, which go in at once, with no plate to wait for, and
  // the safe pulses for each as it has it; with no such tool nothing drops, and the safe,
  // which stands since the sandbox, pulses as the key is swapped at the door, which flicks
  // then (the pieces part, by the same time).
  function arrived(piece: Exclude<PieceName, 'sandbox'>): void {
    if (later.has(piece)) return;
    later.add(piece);
    if (piece === 'inference') {
      tweens.cancel(waking);
      if (calm()) conduct.wake(false);
      else tweens.after(INFERENCE.lanes, () => conduct.wake(false), waking);
    }
    if (piece === 'inference' || piece === 'provider') {
      keysDue = keysOf(piece) > 0 ? { piece, plates: 0 } : null;
      bookKeys();
    }
    if (piece === 'provider' && keysDue === null) {
      tweens.cancel(firstPulse);
      tweens.after(PROVIDER.flick, () => safe.pulse(), firstPulse);
    }
  }

  // The Gateway and the safe at rest, standing or not: nothing of the sandbox's beats is still
  // to come. A safe cut short in its drop stands, and a pulse that waited for it is let go.
  function standOutside(shown: boolean): void {
    tweens.cancel(outside);
    outsideDue = false;
    gateway.set(shown);
    safe.set(shown);
  }

  // The sandbox is being made, is in, or failed to go in. Its beats play in the pieces part,
  // from `applying`: on the first, as the glass comes down, the robot goes to sleep, and on the
  // fourth the Gateway and the safe drop in, which with calm motion are there at once. A
  // sandbox that comes in while its beats play lets them play out; one that is in with none
  // played has both at once, and the robot asleep at once; and one that failed has neither, and
  // wakes the robot at once.
  function sandbox(state: 'applying' | 'in' | 'failed'): void {
    if (state === 'applying') {
      if (sandboxIn || outsideDue || gateway.placed()) return;
      conduct.sleep(false);
      outsideDue = true;
      tweens.after(
        BEAT_MS * GATEWAY_BEAT,
        () => {
          outsideDue = false;
          gateway.drop();
          safe.drop();
        },
        outside,
      );
      return;
    }
    const was = sandboxIn;
    sandboxIn = state === 'in';
    // A sandbox that came, or went, is another shell: its screen starts fresh, as a snapshot
    // of the room would then find it.
    if (sandboxIn !== was) wipe();
    showName();
    if (!sandboxIn) {
      // No sandbox: nothing stands outside for it, no piece after it is in, no key drops, and
      // the robot is awake.
      forgetKeys();
      later.clear();
      standOutside(false);
      tweens.cancel(waking);
      conduct.wake(true);
      return;
    }
    // The to-do list comes with the sandbox: its cabinet flies inside.
    if (!cabinets.inside()) cabinets.moveNotesInside(true);
    if (!outsideDue && !gateway.placed()) standOutside(true);
    // The robot sleeps since the first beat; with none played, it is asleep at once.
    if (!later.has('inference')) conduct.sleep(true);
  }

  // The plaque and the desk's screen name the sandbox once it is in.
  function showName(): void {
    const shown = sandboxIn ? sandboxName : null;
    if (shown !== plaqueName) pedestal.plaque.draw(shown);
    plaqueName = shown;
    desk.screen.title(shown);
  }

  // A picture the agent made, the Code lab's chart, on the desk's screen: once it has come
  // back, and the orb that carries it from the bench has landed (tools/codelab.ts, which flies
  // it from the same command, for ORB_MS); with calm motion no orb flies, and it is there as it
  // comes. Not if a newer one was asked for meanwhile, or the screen wiped.
  function showPicture(url: string): void {
    pictureAsks += 1;
    const asked = pictureAsks;
    void loadPicture(url).then((copy) => {
      if (copy === null || gone || asked !== pictureAsks) return;
      const show = () => {
        if (gone || asked !== pictureAsks) return;
        desk.screen.chart(copy, pictureName(url));
        ctx.wake();
      };
      if (calm()) show();
      else tweens.after(ORB_MS, show, landing);
      ctx.wake();
    });
  }

  // The desk's screen starts fresh, for another shell; a picture still on its way to it is not
  // shown.
  function wipe(): void {
    pictureAsks += 1;
    tweens.cancel(landing);
    desk.screen.clear();
  }

  // notes.md flies into the drop box, which stands there first if it did not yet, and is full
  // once they land; or home to the desk. With calm motion they are there at once, and the box's
  // lid open.
  function moveNotes(to: 'dropbox' | 'desk'): void {
    if (to === 'desk') {
      if (calm()) notes.place('desk');
      else notes.toDesk();
      return;
    }
    if (calm()) {
      box.set('full', tweens);
      notes.place('box');
      return;
    }
    if (box.look() === 'absent') box.set('empty', tweens);
    notes.toBox();
  }

  // The room as `state` has it: a snapshot. Everything the state names is exactly as it says,
  // at once and at rest, and what already is so is left as it is. What the state does not name,
  // the agent's run in the room, goes on unless the snapshot is of another agent (another build,
  // or other homes for its models), or the first: then the room starts over, the robot at home
  // with nothing in use, no request on its way, no model thinking and nothing picked. And the
  // desk's screen is wiped when the snapshot is of another shell: another build, a sandbox that
  // came or went, or one by another name. Each is told by what the room shows now, which a
  // command since the last snapshot may have brought: a home that came in, the sandbox that
  // went in.
  function sync(state: BoothRoomState): void {
    const stood = homes.standing();
    const rebuilt = state.built !== built;
    const anotherAgent =
      rebuilt || state.homes.spark !== stood.spark || state.homes.cloud !== stood.cloud;
    const anotherShell =
      rebuilt ||
      state.sandboxName !== sandboxName ||
      state.pieces.includes('sandbox') !== sandboxIn;
    built = state.built;
    sandboxIn = state.pieces.includes('sandbox');
    sandboxName = state.sandboxName;
    tools.clear();
    for (const tool of state.tools) tools.add(tool);
    if (anotherShell) wipe();
    showName();
    if (state.notesInside) cabinets.moveNotesInside(false);
    else cabinets.moveNotesOutside();
    homes.set(state.homes, state.switchyard, anotherAgent);
    // The Gateway and the safe stand with the sandbox, and not before it. A snapshot draws no
    // key, and the safe does not pulse later for a provider that a snapshot brought.
    standOutside(sandboxIn);
    tweens.cancel(firstPulse);
    forgetKeys();
    later.clear();
    for (const piece of state.pieces) if (piece !== 'sandbox') later.add(piece);
    box.set(state.dropBox, tweens);
    // The notes where the state has them, unless they lie there already.
    const [where, home] =
      state.dropBox === 'full' ? (['box', box.group] as const) : (['desk', desk.group] as const);
    if (desk.folder.parent !== home) notes.place(where);
    // The robot shows once a brain is in; and it is asleep with the sandbox alone round it,
    // where the agent cannot reach its model, and awake before the sandbox and from the
    // inference policy on. One that sleeps already, or is on its way down, is left to it.
    const shown = state.homes.spark || state.homes.cloud;
    const asleep = sandboxIn && !state.pieces.includes('inference');
    tweens.cancel(waking);
    if (!anotherAgent) {
      conduct.show(shown);
      if (asleep) conduct.sleep(true);
      else conduct.wake(true);
      return;
    }
    requests.clear();
    forgetPulses();
    face.clear();
    fx.clear();
    conduct.reset(shown, asleep);
  }

  function apply(c: SceneCommand): void {
    if (c.kind !== 'capsule' && c.kind !== 'mood') face.other();
    if (c.kind === 'boothSync') drawn = 'snapshot';
    else if (c.kind === 'lamp') drawn = drawn !== 'no' && c.look === 'amber' ? 'waiting' : 'no';
    else if (c.kind !== 'capsule') drawn = 'no';
    switch (c.kind) {
      case 'boothSync':
        sync(c.state);
        break;
      case 'piece':
        if (c.piece === 'sandbox') sandbox(c.state);
        else if (c.state === 'in') arrived(c.piece);
        break;
      // The pieces part's, heard here for when the key of the plate's piece is due.
      case 'plate':
        if (keysDue !== null && c.piece === keysDue.piece) {
          keysDue.plates += 1;
          bookKeys();
        }
        break;
      case 'think':
        homes.think(c.lane, c.on, clock());
        break;
      case 'pick':
        homes.pick(c.lane, clock());
        break;
      case 'appear':
        homes.appear(c.object);
        // The robot shows once a brain is in: with its first brain's home.
        if (c.object !== 'switchyard') conduct.show(true);
        break;
      case 'toolResult':
        if (c.result.kind === 'picture' && c.result.where === 'desk') showPicture(c.result.url);
        break;
      case 'todo':
        conduct.todo(c.lines);
        break;
      case 'safe':
        pulseSafe(c.arrives);
        break;
      case 'walk':
        if (isBooth(c.to)) conduct.walk(c.to);
        break;
      case 'use':
        if (isBooth(c.item)) conduct.use(c.item, c.line);
        break;
      case 'done':
        if (isBooth(c.item)) conduct.done(c.item, c.result);
        break;
      // The stop's own face waits for its request to reach the door (face.ts).
      case 'mood':
        face.mood(c.mood);
        break;
      case 'brainIn':
        conduct.brainIn(c.colors);
        break;
      case 'capsule':
        // Whichever way the command names, a tube or a fiber: here every request flies to the
        // door.
        if (c.outcome === 'stopped') {
          // A request that sets off while the robot sleeps is stopped for a robot that
          // slept: its stop is told as such.
          const slept = conduct.slumber() !== 'awake';
          requests.send(c, { watch: face.stopped(slept), still: drawn === 'waiting' });
        } else {
          if (c.outcome !== 'returns') face.other();
          requests.send(c);
        }
        break;
      case 'notes':
        moveNotes(c.to);
        break;
      // The tools part's, heard here for what stands in the robot's way.
      case 'arrive':
        for (const tool of c.tools) tools.add(tool);
        break;
      case 'leave':
        tools.delete(c.tool);
        break;
    }
  }

  // Before the first snapshot: the furniture and the cabinets, and no agent yet.
  showName();
  homes.set({ spark: false, cloud: false }, false, true);
  conduct.reset(false);

  return {
    apply,
    update(now, dt) {
      let moving = conduct.update(now, dt);
      if (fx.update(now)) moving = true;
      requests.update(now);
      if (homes.update(now, dt)) moving = true;
      return moving;
    },
    anchors(into, project) {
      for (const id of fixed) {
        const { group, top } = things[id];
        if (group.visible) into.objects[id] = project(group.localToWorld(point.copy(top)));
      }
      if (box.look() !== 'absent') {
        into.dropBox = project(box.top(point));
        into.objects.dropbox = into.dropBox;
      }
      if (robot.root.visible) {
        into.robotHead = project(robot.headTop(point));
        into.objects.robot = into.robotHead;
      }
      into.doorWait = project(requests.waitsAt(point));
      requests.each((at, id, arrived) =>
        into.capsules.push({ ...project(at), ...(id === undefined ? {} : { id }), arrived }),
      );
    },
    pick(ray: Raycaster) {
      for (const hit of ray.intersectObject(root, true)) {
        const o = hit.object;
        // Glows, sparks and soft shadows are not things to point at.
        if ((o as Sprite).isSprite || o.userData.baseOp !== undefined) continue;
        const found = objectOf(o);
        if (found === null) continue;
        // The floor, or the pedestal, stands in front of whatever is behind it.
        return found === 'none' ? null : { kind: 'object', id: found, distance: hit.distance };
      }
      return null;
    },
    // The room has no glass of its own, and the world takes the shadows away: nothing to change.
    setQuality() {},
    settle() {
      conduct.settle();
      fx.clear();
      homes.settle(clock());
    },
    dispose() {
      gone = true;
      // Everything of the room's that moves, or waits to, stopped for good, and a caption of
      // its own that was up comes down: the page may go on without this room.
      tweens.cancel(firstPulse);
      tweens.cancel(landing);
      tweens.cancel(outside);
      tweens.cancel(waking);
      forgetKeys();
      gateway.stop();
      forgetPulses();
      conduct.stop();
      requests.clear();
      face.clear();
      fx.clear();
      homes.stop();
      safe.stop();
      cabinets.stop();
      desk.screen.clear();
      notes.place(notes.where());
      box.set(box.look(), tweens);
      disposeTree(mat);
      disposeTree(root);
      ctx.scene.remove(mat, root);
    },
  };

  // The object a mesh belongs to, by the nearest named group it is in: notes.md is the desk's on
  // the desk, and the drop box's in it. 'none' for what is nobody's, the floor and the pedestal;
  // null for what cannot be pointed at: what is not drawn, it or a group it is in, and a request
  // on its way.
  function objectOf(o: Object3D): RoomObjectId | 'none' | null {
    let id: RoomObjectId | undefined;
    for (let at: Object3D | null = o; at !== null && at !== root; at = at.parent) {
      if (!at.visible || at === requests.group) return null;
      id ??= at.userData.object as RoomObjectId | undefined;
    }
    return id ?? 'none';
  }
}
