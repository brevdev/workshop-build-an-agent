// For the room's tests: how the room on screen says it draws (state/roomStatus.ts), in the line
// the demo's presenter's Health panel showed for it, word for word. That panel is not in this
// client; the room still reports itself there, and the tests read the report through this.
import type { QualityStep } from '../scene/engine/quality';
import { type RoomStatus, useRoomStatus } from '../state/roomStatus';

// Each quality step of the 3D room by what it has given up, in the order it gives them up.
const STEPS: Record<QualityStep, string> = {
  0: 'full quality',
  1: 'plain glass',
  2: 'no bloom',
  3: 'no shadows',
  4: 'pixel ratio 1',
};

// The 3D room's frame rate, quality step and graphics card, or why the flat room is drawn in its
// place, or that no room is drawn at all, and why.
function roomLine(room: RoomStatus): string {
  if (room.kind === 'none') return `3D room: off, no room drawn (${room.reason ?? 'unknown'})`;
  if (room.kind === '2d') {
    return `3D room: off, drawing the flat room (${room.reason ?? 'unknown'})`;
  }
  if (room.fps === null) return '3D room: no frame rate yet';
  const step = STEPS[room.step ?? 0];
  return `3D room: ${room.fps} fps, ${step}${room.gpu === null ? '' : ` (${room.gpu})`}`;
}

export function RoomLine() {
  return <p>{roomLine(useRoomStatus())}</p>;
}
