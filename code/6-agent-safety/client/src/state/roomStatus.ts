// How the room is drawn, for whoever needs to know beyond the room itself: the presenter's Health
// panel reads it, and so do the stage's words, which wait for a request's flight only where a
// room flies it (chatLanding.ts). The room on screen sets it (Room3D): 3D as it starts, the
// frame rate, step and graphics card as the scene reports them, or 2D, and why, when it falls
// back; and the stage's room says when no room is drawn at all (StageRoom, RoomFloor). One room
// is on screen at a time.
import { useSyncExternalStore } from 'react';
import type { QualityStep } from '../scene/engine/quality';

export type RoomStatus = {
  // What is drawn: the 3D room, the flat room in its place, or no room.
  kind: '3d' | '2d' | 'none';
  // Why the 2D room is drawn in the 3D room's place, or why none is drawn; null while the 3D
  // room is.
  reason: string | null;
  // The 3D room's frame rate and quality step as it last reported them, and the graphics card it
  // draws on; null until it has said.
  fps: number | null;
  step: QualityStep | null;
  gpu: string | null;
};

let status: RoomStatus = { kind: '3d', reason: null, fps: null, step: null, gpu: null };
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useRoomStatus(): RoomStatus {
  return useSyncExternalStore(subscribe, () => status);
}

// Whether the room on screen flies requests to its door: the 3D room alone. The flat room
// shows each at its end, and with no room drawn there is nothing to fly. For what reads the
// status outside a render; a component reads useRoomStatus, which draws it anew as it changes.
export function roomFlies(): boolean {
  return status.kind === '3d';
}

// The status with `next`'s fields in place of its own. Nothing is told when nothing changed.
export function setRoomStatus(next: Partial<RoomStatus>): void {
  const merged = { ...status, ...next };
  const keys = Object.keys(merged) as (keyof RoomStatus)[];
  if (keys.every((key) => merged[key] === status[key])) return;
  status = merged;
  for (const listener of listeners) listener();
}
