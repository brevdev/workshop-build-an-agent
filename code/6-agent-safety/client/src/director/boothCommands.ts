// The booth room's commands as its director writes them (scene/commands.ts): the few it sends
// from more than one place, each said once.
import { REACH_MS } from '../scene/booth/reach';
import type { BoothRoomState, PieceName, SceneCommand, ToolId } from '../scene/commands';

export type Lane = 'spark' | 'cloud';
export type Mood = Extract<SceneCommand, { kind: 'mood' }>['mood'];
type Capsule = Extract<SceneCommand, { kind: 'capsule' }>;

export const HOME: SceneCommand = { kind: 'home' };

// The safe's pulse and the door's flick: at once, or, where a request rides to the door for
// them, as it gets there (`riding`), which is REACH_MS after it sets off.
export function safe(riding = false): SceneCommand {
  return riding ? { kind: 'safe', arrives: REACH_MS } : { kind: 'safe' };
}

export function flick(riding = false): SceneCommand {
  return riding ? { kind: 'flick', arrives: REACH_MS } : { kind: 'flick' };
}

export function sync(state: BoothRoomState): SceneCommand {
  return { kind: 'boothSync', state };
}

export function piece(name: PieceName, state: 'applying' | 'in' | 'failed'): SceneCommand {
  return { kind: 'piece', piece: name, state };
}

export function mood(as: Mood): SceneCommand {
  return { kind: 'mood', mood: as };
}

// A request on its way: `id` is the feed line it stands for, and `from` the tool it leaves from.
export function capsule(
  tone: Capsule['tone'],
  outcome: Capsule['outcome'],
  id?: string,
  from?: ToolId,
): SceneCommand {
  return {
    kind: 'capsule',
    via: 'tube',
    tone,
    outcome,
    ...(id === undefined ? {} : { id }),
    ...(from === undefined ? {} : { from }),
  };
}
