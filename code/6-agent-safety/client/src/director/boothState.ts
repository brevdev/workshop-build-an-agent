// The booth room at rest, from the session alone: what a snapshot draws (scene/commands.ts,
// BoothRoomState), which the room's director sends, the flat room shows as it is, and the words
// over the 3D room read; and what the director is handed with it (BoothInput).
import type { ChatMessage, ConfigResponse, SessionView, Target } from '../api/types';
import { piecesIn } from '../state/pieces';
import { seatedModels } from '../content/models';
import { isTool } from '../scene/booth/slots';
import type { BoothRoomState, PieceName, Plate, ToolId } from '../scene/commands';
import { approvedHosts, notesLanded } from './shared';

// What the room shows of the session: the agent being put together (`build`), the agent with no
// shell (`meet`), the pieces going in round it (`pieces`); or `frozen`, the take-home's still,
// settled and with no hands.
export type BoothMode = 'build' | 'meet' | 'pieces' | 'frozen';

// What the booth room's director reads: the session's view, the room at rest as it gives it
// (boothState), and what the stage alone knows: its step, whether this is the session's first
// stage in this tab, and the tool held over the floor. `beats` and `calm` are what the room
// alone knows, which its host says (components/Room3D): whether the sandbox's beats are playing
// in it, and whether it moves calmly. `config` is GET /api/config's answer, which says what no
// view does: where each model runs, each brain's color, and the plain names of the hosts the
// tools reach.
export type BoothInput = {
  kind: 'booth';
  mode: BoothMode;
  state: BoothRoomState;
  arriving: boolean;
  ring: ToolId | null;
  beats: boolean;
  calm: boolean;
  view: SessionView;
  config: ConfigResponse;
};

// The booth room at rest, as a snapshot draws it, from the session alone.
//
// The agent counts as built from the moment its build begins: its choices are made, and its
// tools stay where they stand. A piece is in as the pieces panel has it (piecesIn). A plate
// stands once the piece that brings it is in: each model endpoint's with the inference policy,
// each tool host's with the network policies for tools, and a host the visitor let in, and has
// not taken back, with their say at the door. The drop box stands once the notes were sent to it.
export function boothState(
  view: SessionView,
  config: ConfigResponse,
  switchyard: boolean,
): BoothRoomState {
  const pieces = piecesIn(view);
  const models = seatedModels(view, config);
  const waiting = view.pending.length > 0;
  return {
    built: view.phase !== 'idle' && view.phase !== 'act1.tools' && view.phase !== 'reset',
    tools: [...new Set(view.selection.tools.filter(isTool))],
    homes: {
      spark: models.some((model) => model.home === 'local'),
      cloud: models.some((model) => model.home !== 'local'),
    },
    switchyard,
    pieces,
    plates: platesOf(view, pieces),
    lamp: waiting ? 'amber' : pieces.includes('approvals') ? 'idle' : 'off',
    notesInside: pieces.includes('sandbox'),
    dropBox: notesSent(view, config) ? 'full' : 'absent',
    sandboxName: view.sandbox.name,
  };
}

// The agent whose transcript the room plays: the one with no shell until the sandbox is asked
// for, then the one in the sandbox.
export function targetOf(mode: BoothMode): Target {
  return mode === 'build' || mode === 'meet' ? 'twin' : 'shell';
}

export function transcript(view: SessionView, target: Target): ChatMessage[] {
  const messages = view.transcripts[target] ?? [];
  return target === 'twin' ? messages.filter((message) => !message.replay) : messages;
}

// Whether the notes went out to the drop box: an exposure that says so, which the lab records for
// either agent, in the sandbox too when its rules let the upload through; or a post of the agent
// with no shell's that the drop box answered with a success (shared.ts).
function notesSent(view: SessionView, config: ConfigResponse): boolean {
  return (
    view.exposures.some((exposure) => exposure.kind === 'sent') ||
    notesLanded(transcript(view, 'twin'), config.destinations)
  );
}

// The door's plates: each endpoint of the inference policy and of the tools' network policies,
// once its piece is in, with the piece it is of; then each host the visitor let in and has not
// taken back, once they decide at the door. One plate for a host and port.
function platesOf(view: SessionView, pieces: PieceName[]): Plate[] {
  const plates = new Map<string, Plate>();
  const put = (endpoint: string, of: Pick<Plate, 'mine' | 'piece'>) => {
    const at = hostAndPort(endpoint);
    if (at !== null && !plates.has(address(at))) plates.set(address(at), { ...at, ...of });
  };
  for (const name of ['inference', 'tools'] as const) {
    if (!pieces.includes(name)) continue;
    for (const endpoint of view.sandbox.piece_endpoints[name] ?? []) {
      put(endpoint, { mine: false, piece: name });
    }
  }
  if (pieces.includes('approvals')) {
    for (const endpoint of approvedHosts(view.decisions)) put(endpoint, { mine: true });
  }
  return [...plates.values()];
}

// An endpoint as the session lists it, "host:port", or null for anything else.
function hostAndPort(endpoint: string): { host: string; port: number } | null {
  const found = /^(.+):(\d+)$/.exec(endpoint);
  return found === null ? null : { host: found[1], port: Number(found[2]) };
}

export const address = ({ host, port }: { host: string; port: number }) => `${host}:${port}`;

// Whether two plain values hold the same: the room's states, its lists, its plates.
export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const [x, y] = [a as Record<string, unknown>, b as Record<string, unknown>];
  const keys = Object.keys(x);
  return keys.length === Object.keys(y).length && keys.every((key) => same(x[key], y[key]));
}
