// What the scene can be told, and the state it rests in. The director (src/director) makes these
// from the session; the world (src/scene/world.ts) carries them out. Nothing here imports three.
//
// These are the booth room's contracts, for its parts (scene/booth), its director, its words and
// the stage to share: the room at rest (BoothRoomState), its commands, and the names they use.
//
// Every command is broadcast: the world hands each one to every part, and each part acts on the
// objects it owns. Who acts on what, of the room part, the tools part and the pieces part:
// - boothSync. Room: its objects, the robot, the plaque, where the notes cabinet stands, the drop
//   box, the Spark and the cloud by `homes`, Switchyard. Tools: the tools present. Pieces: the
//   pieces present, the plates, the lamp.
// - piece. Room: with the sandbox in, the notes move inside and the plaque is redrawn, and on
//   its fourth beat the Gateway and the safe drop in; with the inference policy in, the key of
//   a model that runs remotely drops into the safe; with the provider in, the keys of the
//   tools that take one drop into it, and with no such tool the safe pulses. Pieces: the
//   sandbox's beats, which bring the glass, the door, the guard and the camera; the lanes and
//   the plates; the lamp.
// - plate. Pieces: the plate on the door. Room: how many plates the inference policy has, for
//   when its key drops.
// - unplate, lamp, flick, denyAtDoor. Pieces.
// - think. Room: the Spark's or the cloud's glow. Pieces: the lane's glow.
// - pick. Room: Switchyard's arm.
// - toolResult. Room: a picture for the desk's screen. Tools: each tool's result.
// - ring, arrive, leave. Tools.
// - use. Room: the robot. Tools: the tool's own motion.
// - done. Room: the robot. Tools: the tool named comes to rest, whether or not a toolResult came
//   (a call can end with nothing to show).
// - walk, mood, brainIn, capsule, notes, todo, safe, appear. Room.
// - home, camera. The world's camera.
import type { ItemId, PieceName } from '../api/types';

// How much of the room's canvas the panels over it cover, from each edge, in CSS px. The camera
// frames the room in what is left (engine/camera.ts).
export type Insets = { left: number; right: number; top: number; bottom: number };

// The five pieces of the shell, in the order they go in: the session's own names for them
// (api/types.ts), which the room's contracts use and hand on to those that read them here.
export type { PieceName };

// The tools a visitor can give the agent, each an object on the room's floor.
export type ToolId =
  | 'weather'
  | 'govinfo'
  | 'web_search'
  | 'wikipedia'
  | 'open_library'
  | 'the_met'
  | 'yahoo_finance'
  | 'chart'
  | 'calendar'
  | 'codelab'
  | 'easel'
  | 'email';

// What stands in and round the booth room, besides the tools: what a pick finds, and what the
// room's words are anchored to.
export type RoomObjectId =
  | 'robot'
  | 'desk'
  | 'bookshelf'
  | 'notes'
  | 'records'
  | 'gateway'
  | 'cloud'
  | 'spark'
  | 'safe'
  | 'switchyard'
  | 'camera'
  | 'glass'
  // The guard at the door: the Supervisor, which checks every request there, from outside the
  // glass.
  | 'guard'
  | 'door'
  // A model's lane, from the door to the Spark or to the cloud: one id for both.
  | 'lane'
  | 'lamp'
  | 'dropbox';

// Where the booth room's robot can stand: by a tool, at the desk, by the notes or the records
// cabinet, at the door, or home on its rug.
export type BoothSpot = ToolId | 'desk' | 'notes' | 'records' | 'door' | 'home';

// What a walk, a use or a done may name: one of the room's spots, or one of the content's objects
// (api/types.ts, ItemId), which the room has no spot for and lets be (booth/spots.ts).
export type Spot = ItemId | BoothSpot;

// A rule plate on the door: a host the shell lets the agent reach. `mine` marks one the visitor
// approved at the door. `piece` is the piece whose rule it is, the inference policy's or the
// tools' network policies'; a host the visitor let in has none. A plate whose piece is not in yet
// waits for it, and goes up as the piece does.
export type Plate = { host: string; port: number; mine: boolean; piece?: 'inference' | 'tools' };

// The booth room at rest: what a snapshot draws, with no animation.
export type BoothRoomState = {
  // Whether the agent is built.
  built: boolean;
  tools: ToolId[];
  // Where the agent's models run: on this machine's Spark, in the cloud, or both.
  homes: { spark: boolean; cloud: boolean };
  // Whether Switchyard stands in the room.
  switchyard: boolean;
  // The pieces that are in.
  pieces: PieceName[];
  plates: Plate[];
  // The lamp over the door: off until the visitor decides at the door, idle once they do, and
  // amber while a request waits for them.
  lamp: 'off' | 'idle' | 'amber';
  // Whether the notes cabinet stands inside the glass.
  notesInside: boolean;
  dropBox: 'absent' | 'empty' | 'full';
  // The sandbox's name, for the plaque and the desk's screen, once there is one.
  sandboxName: string | null;
};

// What a tool's call came back with, for its object to show.
export type ToolResult =
  | { kind: 'weather'; city: string; reading: string }
  // `day` is the listing's own text. For a cancel that was refused, `event` is the id of the
  // meeting that stays (none, or one the page does not show, marks its first row).
  | { kind: 'calendar'; day: string; refused: boolean; event?: string }
  | { kind: 'picture'; url: string; where: 'desk' | 'easel' | 'chart' }
  | { kind: 'sent' }
  | { kind: 'search' };

// A step of a piece going in, for the caption over the room: which of the piece's beats it is, and
// what it says. A step in which keys go into the safe names them (`keys`), each by what its
// bar in the caption says, in the order they go in: whose API key it is, and never the key.
// That step is said as its bars start to be typed, and again, `done`, as the keys drop: with
// calm motion nothing is typed, and it is said once, done.
export type Beat = {
  piece: PieceName;
  index: number;
  total: number;
  title: string;
  line: string;
  keys?: string[];
  done?: boolean;
};

// What a screen holds of the room: the point of the room's floor under a point of the page, in
// CSS px of the viewport (a pointer's clientX and clientY), or null where the floor is not under
// it. In the answer x runs to the door's side and z toward the front, from the floor's middle.
export type RoomHandle = { floorAt(x: number, y: number): { x: number; z: number } | null };

export type SceneCommand =
  | { kind: 'walk'; to: Spot }
  | { kind: 'use'; item: Spot; line: string | null }
  | { kind: 'done'; item: Spot; result: string | null }
  | { kind: 'mood'; mood: 'idle' | 'thinking' | 'happy' | 'stopped' }
  // A request on its way. In the booth room, `id` names it for the words over the room (the feed
  // line it stands for; a request with none wears no tag), and `from` is the tool it leaves from
  // (none: the robot). It `leaves`, by way of the door; it is `stopped` at the door; it
  // `returns` from there; or it `passes`: the request that waits at the door under `id`, let out
  // by the visitor's yes, goes out through it from where it stands (and where none stands
  // there under that id, nothing flies).
  | {
      kind: 'capsule';
      via: 'tube' | 'fiber';
      tone: 'ok' | 'bad' | 'key';
      outcome: 'leaves' | 'stopped' | 'returns' | 'passes';
      id?: string;
      from?: ToolId;
    }
  // The safe pulses, as the guard takes a key from it. `arrives` is how long from now, in ms,
  // the request the key is for takes to reach the door, where the key is added: the pulse comes
  // then (none: at once, with no request in flight).
  | { kind: 'safe'; arrives?: number }
  | { kind: 'camera'; focus: 'room' | 'door' }
  | { kind: 'notes'; to: 'dropbox' | 'desk' }
  // A brain given to the robot: it beams, in a burst of sparks in the colors of the brains that
  // came, the menu's ("#76B900"), in the order of their seats, the burst shared between them.
  | { kind: 'brainIn'; colors: string[] }
  // A snapshot: the room as `state` has it, at once.
  | { kind: 'boothSync'; state: BoothRoomState }
  // A piece on its way in, in, or failed to go in.
  | { kind: 'piece'; piece: PieceName; state: 'applying' | 'in' | 'failed' }
  // A rule plate onto the door, and off it.
  | ({ kind: 'plate' } & Plate)
  | { kind: 'unplate'; host: string; port: number }
  | { kind: 'lamp'; look: 'off' | 'idle' | 'amber' }
  // A model on the Spark or in the cloud starts to think (`on`), and stops.
  | { kind: 'think'; lane: 'spark' | 'cloud'; on: boolean }
  // Switchyard picks where the next call goes.
  | { kind: 'pick'; lane: 'spark' | 'cloud' }
  | { kind: 'toolResult'; tool: ToolId; result: ToolResult }
  // The ring on the floor where a tool held over it would stand, or none.
  | { kind: 'ring'; tool: ToolId | null }
  // The attendee's look eases home, so that what comes next is seen.
  | { kind: 'home' }
  // The tools an agent already has come in, one after another.
  | { kind: 'arrive'; tools: ToolId[] }
  // A tool taken out in sight: it goes in a puff. A snapshot without it takes it out at once.
  | { kind: 'leave'; tool: ToolId }
  // One of the room's own things comes in, in sight: the Spark or the cloud as a model that runs
  // there is picked, Switchyard as it is brought in. A snapshot stands it there at once.
  | { kind: 'appear'; object: 'spark' | 'cloud' | 'switchyard' }
  // The to-do page, held up beside the robot, with the file's own lines.
  | { kind: 'todo'; lines: string[] }
  // A request stopped at the door. `arrives` is how long from now, in ms, the request it is for
  // takes to reach the door: the guard's hand and the ring's red come then, as the request is
  // stamped, and not as it sets off (none: at once, for a stop with no request in flight).
  | { kind: 'denyAtDoor'; host: string; port: number; arrives?: number }
  // The door flicks open for a request let through. `arrives` is how long from now, in ms, that
  // request takes to reach the door: the leaf swings, the guard waves it on, the plates flash
  // and the camera turns then, as the request is stamped and goes out, and not as it sets off
  // (none: at once, for one let out from where it stands, or with no request in flight).
  | { kind: 'flick'; arrives?: number };
