// The five pieces of the shell in the booth room, the scene's pieces part (parts.ts): what
// OpenShell adds to the room as each piece goes in, from the demo's design mockup 13 and the
// live page built on it. The sandbox: the glass; the door in it and the guard outside at the
// door, together; and the audit camera on its corner, a beat each while the sandbox is being
// made, and then a fourth for the Gateway, which is the room part's to bring. The inference
// policy: the lanes from the door to the models, and a rule plate for each model endpoint. The
// network policies for tools: a plate for each tool host. The provider: the door flicks as the
// key is swapped there. And the visitor at the door: a lamp over it, amber while a request
// waits.
//
// It owns the pieces' column of the commands (commands.ts): the pieces, the plates and the lamp
// of a boothSync, piece, plate, unplate, lamp, flick, denyAtDoor, and a lane's glow while a model
// thinks. The sandbox's beats play on `applying`; every other piece plays once it is `in`.
import { Group, type Object3D, type Raycaster, Vector3 } from 'three';
import type { Beat, BoothRoomState, PieceName, Plate, SceneCommand } from '../../commands';
import { disposeTree } from '../../helpers';
import type { PartContext, PartPick, ScenePart } from '../../parts';
import { Particles } from '../../room/particles';
import type { Anchor, Outline } from '../../world';
import { doorwayOf } from '../doorway';
import { CASE, DOOR, GUARD_HOME, GY } from '../layout';
import { buildAuditCam } from './auditCam';
import {
  BEAT_MS,
  GATEWAY_BEAT,
  INFERENCE,
  type Kit,
  partTweens,
  PROVIDER,
  SANDBOX_MS,
  sandboxBeat,
  TOOLS,
  WAIT_PULSE,
} from './beats';
import { buildDoor, DOOR_CARD_AT, DOOR_FRAME_TOP, DOOR_NAME_AT, DOOR_PT } from './door';
import { buildGlass } from './glass';
import { buildGuard } from './guard';
import { buildLamp } from './lamp';
import { buildLanes } from './lanes';
import { buildPlates } from './plates';

// Where the glass's, the camera's and the guard's names stand, in the part's frame: over the
// middle of the room, over the camera, and over the guard at its post (the mockup's anchorOf:
// each block's own point, and 0.25 up).
const GLASS_NAME_AT = new Vector3(0, 2.65, 0);
const CAMERA_NAME_AT = new Vector3(-CASE.w / 2, CASE.y + CASE.h + 0.75, CASE.d / 2);
const GUARD_NAME_AT = new Vector3(GUARD_HOME.x, GUARD_HOME.y + 1.2, GUARD_HOME.z);
// The plates' lights as a request passes the door.
const PASS_FLARE = 26;

// The door as it stands in its pane, frame and ring included, and the guard at its post, each
// as the corners of a box in the part's frame: what they cover of the canvas is the box round
// those corners as the camera sees them (outline).
const FRAME = 0.11;
const DOOR_CORNERS = [-1, 1].flatMap((side) =>
  [DOOR.cy - DOOR.h / 2 - FRAME, DOOR_FRAME_TOP].map(
    (y) => new Vector3(CASE.w / 2, CASE.y + y, DOOR.z + side * (DOOR.w / 2 + FRAME)),
  ),
);
const GUARD = { half: 0.24, tall: 0.9 };
const GUARD_CORNERS = [-1, 1].flatMap((x) =>
  [-1, 1].flatMap((z) =>
    [0, GUARD.tall].map(
      (y) =>
        new Vector3(GUARD_HOME.x + x * GUARD.half, GUARD_HOME.y + y, GUARD_HOME.z + z * GUARD.half),
    ),
  ),
);

// The box on the canvas round `points`, or none while none of them is in sight.
function outline(points: Anchor[]): Outline | undefined {
  if (!points.some((point) => point.visible)) return undefined;
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  return { l: Math.min(...xs), t: Math.min(...ys), r: Math.max(...xs), b: Math.max(...ys) };
}

export function createPiecesPart(ctx: PartContext): ScenePart {
  const root = new Group();
  root.position.y = GY;
  ctx.scene.add(root);
  const anim = partTweens(ctx.tweens);
  const kit: Kit = { root, anim, fx: new Particles(root), calm: () => ctx.reducedMotion() };
  const doorway = doorwayOf(ctx.tweens);

  const glass = buildGlass(kit, ctx.scene.environment);
  const camera = buildAuditCam(kit);
  const guard = buildGuard(kit);
  const door = buildDoor(kit, glass);
  const lamp = buildLamp(kit, glass);
  // The pieces in the room, which the plates ask after: one whose piece is not in waits for it.
  const inn = new Set<PieceName>();
  const plates = buildPlates(kit, door.group, (piece) => inn.has(piece));
  const lanes = buildLanes(kit);

  // Where the agent's models run, as the last snapshot said, with any home that came in since;
  // and whether the agent was built then, or null before the first snapshot. By these a
  // snapshot is of the same agent or of another, as the room part tells it (../index.ts, sync):
  // another agent's takes the requests on their way with it, and so the stops that wait for them.
  let homes: BoothRoomState['homes'] = { spark: false, cloud: false };
  let built: boolean | null = null;
  // The stops that wait for their requests to reach the door, by "host:port". One stop for one
  // request: any further stop for its host joins the one that waits. And the flicks that wait
  // for theirs, each its own request's.
  const waits = new Map<string, object>();
  const flicks = new Set<object>();
  // The sandbox being made: its beats play, and once they are over its glass glows in pulses
  // until it is in. `waitFrom` is when the pulses began, on the scene's clock.
  let making = false;
  let beatsOver = true;
  let waitFrom: number | null = null;
  let waitGlow = 0;
  // Whether a beat's caption is up, and the last frame's time.
  let captioned = false;
  let last = 0;
  // The owners of the sandbox's beats and of the other pieces' steps.
  const BEATS = {};
  const STEPS = {};

  function caption(beat: Beat | null): void {
    if (beat === null && !captioned) return;
    captioned = beat !== null;
    ctx.onBeat(beat);
  }

  // The glass, the door in it, the guard at the door and the camera at rest, standing or not.
  function standSandbox(shown: boolean): void {
    glass.rest(shown);
    door.rest(shown);
    guard.rest(shown);
    camera.rest(shown);
  }

  function endBeats(): void {
    anim.cancel(BEATS);
    making = false;
    beatsOver = true;
    waitFrom = null;
    waitGlow = 0;
    caption(null);
  }

  // The sandbox is being made: the glass; then the door, cut in it, and the guard, which comes
  // to stand at it, together; then the camera. A beat each, and a fourth that only says the
  // Gateway here: its tower stands outside, and is the room part's to drop in then.
  function makeSandbox(): void {
    if (making || inn.has('sandbox')) return;
    making = true;
    beatsOver = false;
    caption(sandboxBeat(0));
    glass.arrive();
    anim.after(
      BEAT_MS,
      () => {
        caption(sandboxBeat(1));
        door.arrive();
        guard.arrive();
      },
      BEATS,
    );
    anim.after(
      BEAT_MS * 2,
      () => {
        caption(sandboxBeat(2));
        camera.arrive();
      },
      BEATS,
    );
    anim.after(BEAT_MS * GATEWAY_BEAT, () => caption(sandboxBeat(GATEWAY_BEAT)), BEATS);
    anim.after(
      SANDBOX_MS,
      () => {
        beatsOver = true;
        caption(null);
      },
      BEATS,
    );
  }

  function sandbox(state: 'applying' | 'in' | 'failed'): void {
    switch (state) {
      case 'applying':
        makeSandbox();
        break;
      case 'in':
        if (inn.has('sandbox')) break;
        inn.add('sandbox');
        // Its beats play out, or are over: only the wait for it ends. With none played, it is
        // there at once.
        if (making) making = false;
        else if (beatsOver) standSandbox(true);
        // A plate that waited for the door alone goes up on it.
        plates.hold(0, INFERENCE.gap);
        break;
      // The glass, the door, the guard and the camera go again.
      case 'failed':
        endBeats();
        inn.delete('sandbox');
        kit.fx.clear();
        standSandbox(false);
        break;
    }
  }

  // A request goes out through the door: the leaf flicks, the guard waves it on, and the lights
  // of the rules flash, as one of them let it through.
  function pass(): void {
    door.flick();
    if (guard.faller.body.visible) guard.wave();
    if (door.present()) plates.flare(PASS_FLARE);
  }

  // A request is let through: as it reaches the door, in `arrives` ms, else at once, and at
  // once with calm motion, in which no request flies. The camera turns to each request it
  // records at the door. The door opens for a request that gets there (doorway.ts): not for
  // one the room part showed no capsule for, as while three stand at the door; nor for one
  // whose flight was lost on the way, its capsule taken for another request: the door does not
  // open at an empty door.
  function passes(arrives: number | undefined): void {
    const play = () => {
      pass();
      camera.record(DOOR_PT);
    };
    const flight = doorway.taken();
    if (arrives === undefined || arrives <= 0 || kit.calm()) {
      play();
      return;
    }
    if (flight === null) return;
    const wait = {};
    flicks.add(wait);
    ctx.tweens.after(
      arrives,
      () => {
        flicks.delete(wait);
        if (flight?.lost !== true) play();
      },
      wait,
    );
  }

  // A request is stopped at the door: its ring turns red, the guard's hand goes up, and the
  // camera turns to it. No rule let it through: the rules' lights stay as they are.
  function stop(): void {
    door.deny();
    if (guard.faller.body.visible) guard.stop();
    camera.record(DOOR_PT);
  }

  // A request to `address` is stopped: as it reaches the door, in `arrives` ms, else at once,
  // and at once with calm motion, in which no request flies. While a stop for the same address
  // waits for its request, another for it is the same request's, whether it says when the
  // request arrives or, coming a view later, does not: the guard stops it once, as it arrives.
  function stops(address: string, arrives: number | undefined): void {
    if (waits.has(address)) return;
    if (arrives === undefined || arrives <= 0 || kit.calm()) {
      stop();
      return;
    }
    const wait = {};
    waits.set(address, wait);
    ctx.tweens.after(
      arrives,
      () => {
        waits.delete(address);
        stop();
      },
      wait,
    );
  }

  // The requests on their way are gone, and the stops and the flicks that waited for them with
  // them.
  function forgetStops(): void {
    for (const wait of [...waits.values(), ...flicks]) ctx.tweens.cancel(wait);
    waits.clear();
    flicks.clear();
  }

  // A piece other than the sandbox is in: its things come.
  function arrive(piece: Exclude<PieceName, 'sandbox'>): void {
    if (inn.has(piece)) return;
    inn.add(piece);
    switch (piece) {
      // The door is the sandbox's, and stands: the lanes draw out from it.
      case 'inference':
        // With calm motion everything of the piece stands at once.
        if (kit.calm()) lanes.draw(homes);
        else anim.after(INFERENCE.lanes, () => lanes.draw(homes), STEPS);
        plates.hold(INFERENCE.plates, INFERENCE.gap);
        break;
      case 'tools':
        plates.hold(TOOLS.first, TOOLS.gap);
        break;
      // The safe is the room's; the key is swapped at the door.
      case 'provider':
        anim.after(
          PROVIDER.flick,
          () => {
            if (!kit.calm()) kit.fx.sparkle(DOOR_PT, 8);
            pass();
          },
          STEPS,
        );
        break;
      case 'approvals':
        lamp.arrive();
        break;
    }
  }

  // A snapshot: the pieces present, the plates and the lamp, at rest.
  function sync(state: BoothRoomState): void {
    // A snapshot of the same agent leaves its requests flying, and their stops and flicks to
    // come.
    const another =
      state.built !== built ||
      state.homes.spark !== homes.spark ||
      state.homes.cloud !== homes.cloud;
    if (another) forgetStops();
    built = state.built;
    anim.stopAll();
    kit.fx.clear();
    endBeats();
    homes = { ...state.homes };
    inn.clear();
    for (const piece of state.pieces) inn.add(piece);
    standSandbox(inn.has('sandbox'));
    lamp.rest(state.lamp, inn.has('approvals') || state.lamp !== 'off');
    lanes.rest(homes, inn.has('inference'));
    plates.lay(state.plates);
  }

  function apply(c: SceneCommand): void {
    switch (c.kind) {
      case 'boothSync':
        sync(c.state);
        break;
      case 'piece':
        if (c.piece === 'sandbox') sandbox(c.state);
        else if (c.state === 'in') arrive(c.piece);
        break;
      case 'plate':
        plates.add({ host: c.host, port: c.port, mine: c.mine, piece: c.piece });
        break;
      case 'unplate':
        plates.remove(c.host, c.port);
        break;
      case 'lamp':
        lamp.set(c.look);
        break;
      case 'flick':
        passes(c.arrives);
        break;
      case 'denyAtDoor':
        stops(`${c.host}:${c.port}`, c.arrives);
        break;
      // A model's home that comes in is the same agent's (sync).
      case 'appear':
        if (c.object !== 'switchyard') homes = { ...homes, [c.object]: true };
        break;
      case 'think':
        lanes.think(c.lane, c.on);
        break;
      // The room's and the tools' own, and the world's camera.
      default:
        break;
    }
  }

  // Shows everything as it is at `now`.
  function paint(now: number): void {
    const glow = Math.max(glass.glow(), waitGlow);
    // Whether a request waits for the visitor: the lamp's look, which the door's ring and the
    // guard's badge take too.
    const waiting = lamp.look() === 'amber';
    glass.paint(glow);
    door.paint(now, glow, waiting);
    lamp.paint(now);
    guard.paint(waiting);
    camera.paint();
    plates.paint(glow);
    lanes.paint();
  }

  const point = new Vector3();
  // Whether `o` is drawn: it, and everything it hangs from in the part, shown.
  const drawn = (o: Object3D): boolean => {
    for (let up: Object3D | null = o; up !== null && up !== root; up = up.parent) {
      if (!up.visible) return false;
    }
    return true;
  };
  // What can be pointed at: the glass with all that stands in its panes, the camera, the guard
  // and the lanes. Dust and sparks are no things.
  const bodies = [glass.faller.body, camera.faller.body, guard.faller.body, lanes.body];
  type Owner = { plate: Plate } | { id: 'glass' | 'door' | 'camera' | 'lamp' | 'guard' | 'lane' };
  // What a thing under the pointer is of: the plate it is part of, or the object, by the nearest
  // group above it that says.
  const ownerOf = (o: Object3D): Owner | null => {
    for (let up: Object3D | null = o; up !== null && up !== root; up = up.parent) {
      if (up.userData.plate !== undefined) return { plate: up.userData.plate as Plate };
      if (up.userData.pick !== undefined) return { id: up.userData.pick };
    }
    return null;
  };

  paint(0);

  return {
    apply,
    update(now, dt) {
      last = now;
      let moving = kit.fx.update(now);
      // Still being made, its beats over: the glass's glow pulses, or holds with calm motion.
      if (making && beatsOver) {
        waitFrom ??= now;
        const k = ((now - waitFrom) % WAIT_PULSE.every) / WAIT_PULSE.ms;
        if (kit.calm()) waitGlow = WAIT_PULSE.peak / 2;
        else {
          waitGlow = k < 1 ? WAIT_PULSE.peak * Math.sin(k * Math.PI) : 0;
          moving = true;
        }
      } else {
        waitFrom = null;
        waitGlow = 0;
      }
      if (door.update(now, lamp.look() === 'amber')) moving = true;
      if (lamp.pulsing()) moving = true;
      if (lanes.update(dt)) moving = true;
      paint(now);
      return moving;
    },
    anchors(into, project) {
      const at = (p: Vector3) => project(point.copy(p).setY(p.y + GY));
      const outlines: NonNullable<typeof into.outlines> = (into.outlines ??= {});
      if (glass.faller.body.visible) into.objects.glass = at(GLASS_NAME_AT);
      if (camera.faller.body.visible) into.objects.camera = at(CAMERA_NAME_AT);
      if (guard.faller.body.visible) {
        into.objects.guard = at(GUARD_NAME_AT);
        outlines.guard = outline(GUARD_CORNERS.map(at));
      }
      if (!glass.faller.body.visible || !door.present()) return;
      into.objects.door = at(DOOR_NAME_AT);
      into.door = at(DOOR_CARD_AT);
      const lane = lanes.nameAt();
      if (lane !== null) into.objects.lane = at(lane);
      const corners = DOOR_CORNERS.map(at);
      if (lamp.shown()) {
        into.objects.lamp = project(lamp.nameAt(point));
        // The lamp stands over the door's frame: the door's outline reaches up to it.
        corners.push(into.objects.lamp);
      }
      outlines.door = outline(corners);
      plates.anchors(into, project, point);
    },
    // The nearest thing of the pieces along the ray. Two of them give way to what is behind
    // them: the glass, as everything stands in it or on it, answers only where nothing else of
    // the pieces is; and a lane's margin, wider than its fiber for the pointer's sake, answers
    // only where nothing but the glass is behind it.
    pick(ray: Raycaster): PartPick {
      let through: number | null = null;
      let beside: number | null = null;
      for (const hit of ray.intersectObjects(bodies, true)) {
        const o = hit.object;
        // A glint is no thing to point at, nor is what is not drawn.
        if (o.userData.noPick || !drawn(o)) continue;
        const owner = ownerOf(o);
        if (owner === null) continue;
        if ('plate' in owner) {
          const { host, port } = owner.plate;
          return { kind: 'plate', host, port, distance: hit.distance };
        }
        if (owner.id === 'glass') through ??= hit.distance;
        else if (o.userData.margin) beside ??= hit.distance;
        else return { kind: 'object', id: owner.id, distance: hit.distance };
      }
      if (beside !== null) return { kind: 'object', id: 'lane', distance: beside };
      return through === null ? null : { kind: 'object', id: 'glass', distance: through };
    },
    setQuality(step) {
      glass.setQuality(step);
    },
    // Everything that moves here runs on the tweens, which the world settles, but for the dust
    // and the sparks, which go; what remains, the glow of a sandbox still being made, a waiting
    // lamp and a thinking lane, goes on while its state lasts.
    settle() {
      kit.fx.clear();
      paint(last);
    },
    // Whatever was under way ends, and a caption that was up comes down: the page may go on
    // without this room.
    dispose() {
      forgetStops();
      anim.stopAll();
      endBeats();
      kit.fx.clear();
      ctx.scene.remove(root);
      disposeTree(root);
      glass.dispose();
    },
  };
}
