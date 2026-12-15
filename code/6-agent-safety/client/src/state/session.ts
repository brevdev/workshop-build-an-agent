// The session view in the browser: the snapshot the stream starts with, changed by each event after
// it, as lab/server/session.py publishes them. Applied in order, the events leave the view that a
// new snapshot would show, but for `started_at`, `last_activity` and `model_steps`, which no event
// carries.
import type {
  Card,
  ChatMessage,
  CommandView,
  Decision,
  Exposure,
  ExportView,
  FeedItem,
  Flow,
  PendingCard,
  Phase,
  RunInfo,
  SandboxView,
  Selection,
  SessionView,
  SetupView,
  Target,
  TwinView,
} from '../api/types';

// One event of the stream: its type, its data, and its id, which is its number on the bus.
export type StreamEvent = { type: string; data: unknown; id?: number };

// The feed keeps its newest items, this many, and the commands that ran theirs: as many as the
// session keeps of each (FEED_KEEP and COMMANDS_KEEP in lab/server/session.py), so that a snapshot
// and the events agree. A test of the server's checks that the numbers are the same.
export const FEED_CAP = 1000;
export const COMMANDS_CAP = 300;

// The prompt cards and the artifacts, which some events carry when the change they report
// recomputed them.
type Recomputed = { cards?: Card[]; artifacts?: Record<string, string> };

// The view after the event. Events before the first snapshot change nothing: until then there is
// no view. Each event the view takes in sets its seq to the event's id.
export function reduce(view: SessionView | null, ev: StreamEvent): SessionView | null {
  if (ev.type === 'snapshot') return numbered(ev.data as SessionView, ev.id);
  if (view === null) return null;
  const next = apply(view, ev);
  return next === undefined ? view : numbered(next, ev.id);
}

// The view with the event applied, or undefined for an event that is not the view's.
function apply(view: SessionView, ev: StreamEvent): SessionView | undefined {
  switch (ev.type) {
    case 'phase': {
      // A piece-flow session's phase events name its flow, for a browser that missed the start.
      const { phase, flow, cards, artifacts } = ev.data as {
        phase: Phase;
        flow?: Flow;
      } & Recomputed;
      return recomputed({ ...view, phase, flow: flow ?? view.flow }, { cards, artifacts });
    }
    case 'selection': {
      const { selection, cards, artifacts } = ev.data as { selection: Selection } & Recomputed;
      return recomputed({ ...view, selection }, { cards, artifacts });
    }
    case 'twin':
      return { ...view, twin: { ...view.twin, ...(ev.data as Partial<TwinView>) } };
    case 'risks':
      // The attendee opened What can go wrong.
      return { ...view, risks: (ev.data as { risks: boolean }).risks };
    case 'sandbox': {
      const { cards, artifacts, ...fields } = ev.data as Partial<SandboxView> & Recomputed;
      return recomputed({ ...view, sandbox: { ...view.sandbox, ...fields } }, { cards, artifacts });
    }
    case 'feed': {
      const { cards, artifacts, ...item } = ev.data as FeedItem & Recomputed;
      const feed = [...view.feed, item].slice(-FEED_CAP);
      return recomputed({ ...view, feed }, { cards, artifacts });
    }
    case 'pending':
      // These cards are the approval cards, not the prompt cards: they replace the stack.
      return { ...view, pending: (ev.data as { cards: PendingCard[] }).cards };
    case 'decision':
      return { ...view, decisions: [...view.decisions, ev.data as Decision] };
    case 'run':
      return { ...view, runs: [...view.runs, ev.data as RunInfo] };
    case 'chat': {
      const { message } = ev.data as { message: ChatMessage };
      return { ...view, transcripts: upsert(view.transcripts, message) };
    }
    case 'routing': {
      // The model Switchyard routed the target's turn to, or null once the turn is over.
      const { target, model } = ev.data as { target: Target; model: string | null };
      return { ...view, routing: { ...view.routing, [target]: model } };
    }
    case 'exposure':
      return { ...view, exposures: [...view.exposures, ev.data as Exposure] };
    case 'export':
      return { ...view, export: { ...view.export, ...(ev.data as Partial<ExportView>) } };
    case 'free_text':
      return { ...view, free_text_unlocked: (ev.data as { unlocked: boolean }).unlocked };
    case 'setup':
      // The lab coming up: the event carries all of it.
      return { ...view, setup: ev.data as SetupView };
    case 'command':
      return { ...view, commands: withCommand(view.commands, ev.data as CommandView) };
    case 'notice':
      // Not part of the view: the stream hook shows it.
      return view;
    default:
      return undefined;
  }
}

function numbered(view: SessionView, id: number | undefined): SessionView {
  return id === undefined ? view : { ...view, seq: id };
}

function recomputed(view: SessionView, { cards, artifacts }: Recomputed): SessionView {
  const next = { ...view };
  if (cards !== undefined) next.cards = cards;
  if (artifacts !== undefined) next.artifacts = artifacts;
  return next;
}

// The commands with `command` in them: in place of the one with its id, as a command that has
// finished comes again, else last, the oldest going past COMMANDS_CAP.
function withCommand(commands: CommandView[], command: CommandView): CommandView[] {
  const at = commands.findIndex((c) => c.id === command.id);
  if (at === -1) return [...commands, command].slice(-COMMANDS_CAP);
  return commands.map((c, i) => (i === at ? command : c));
}

// The transcripts with the message in its target's: in place of the one with its id, else last.
function upsert(
  transcripts: SessionView['transcripts'],
  message: ChatMessage,
): SessionView['transcripts'] {
  const transcript = transcripts[message.target] ?? [];
  const at = transcript.findIndex((m) => m.id === message.id);
  const next =
    at === -1 ? [...transcript, message] : transcript.map((m, i) => (i === at ? message : m));
  return { ...transcripts, [message.target]: next };
}
