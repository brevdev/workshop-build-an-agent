// A snapshot in the middle of a session. The backend publishes one when it lets go of a
// sandbox's door: the presenter skips back to the build with a request waiting, or the next
// seal tears the old sandbox down, and the cards and the decisions of that sandbox go
// (shellblocks/server/session.py, forget_the_door). No event takes a decision back, so the
// whole view is sent again, in the same session.
//
// The page takes it as it takes a reconnect's: the room is drawn from nothing with what it last
// drew (components/Room3D/Room3D.tsx: directBooth(null, next, last)), the stage's words take
// the view as landed (state/chatLanding.ts), and the technical strip says the session's line
// once (technical/technicalLog.ts). Here each is shown to start over cleanly on it: nothing is
// left at the door, no flight is played again, and no line is said twice.
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { SessionView } from '../api/types';
import { stageStep } from '../components/stage/stageStep';
import type { SceneCommand } from '../scene/commands';
import { forgetLanding, landedView, nextLanding } from '../state/chatLanding';
import type { TechEvent } from '../technical/eventLog';
import { technicalRows } from '../technical/technicalLog';
import { feedLine } from '../technical/testFeed';
import { fakeCanvas, FULL, room as sceneRoom } from '../test/boothRoom';
import { config, dropBoxCard, newHostCard } from '../test/fixtures';
import { at, decided, first, GITHUB_REFUSED, sandbox, WEATHER_ALLOWED } from '../test/pieceFlow';
import { boothInput, directBooth } from './booth';

fakeCanvas();

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(1793311800000);
  forgetLanding();
});

afterEach(() => vi.useRealTimers());

// The lines of these sessions, as the sandbox's log has them: a request to GitHub that the door
// stopped in run 1, and one to the weather service that it let out in run 2.
const STOPPED_RAW =
  `[${at(1) + 1}.000] [sandbox] [OCSF ] [ocsf] NET:OPEN [MED] DENIED /usr/local/bin/python3.13(301) ` +
  '-> raw.githubusercontent.com:443 [policy:- engine:opa]';
const LET_OUT_RAW =
  `[${at(2) + 1}.000] [sandbox] [OCSF ] [ocsf] NET:OPEN [INFO] ALLOWED /usr/local/bin/python3.13(301) ` +
  '-> api.open-meteo.com:443 [policy:weather_open_meteo engine:opa]';
const stopped = feedLine(STOPPED_RAW, {
  id: 'stopped-1',
  run: 1,
  layer: 'network',
  sentence: GITHUB_REFUSED,
  event: {
    ...feedLine(STOPPED_RAW).event,
    kind: 'denied',
    host: 'raw.githubusercontent.com',
    port: 443,
  },
});
const letOut = feedLine(LET_OUT_RAW, {
  id: 'let-out-2',
  run: 2,
  layer: 'network',
  sentence: WEATHER_ALLOWED,
  event: { ...feedLine(LET_OUT_RAW).event, host: 'api.open-meteo.com', port: 443 },
});

// Every piece in. New host's request waits at the door with its card, its run held there; the
// visitor has let the drop box in; and a second ask is under way, its request to the weather
// service on its way out.
const BEFORE: SessionView = sandbox(
  first(5),
  [
    { card: 'new_host', held: true },
    { card: 'weather', status: 'streaming' },
  ],
  {
    feed: [stopped, letOut],
    pending: [newHostCard],
    decisions: [decided('approved', dropBoxCard, 1)],
  },
);

// The presenter skips back to the build: the session is at the build again, in its sandbox's
// place, the ask cut short. The door's cards and decisions are let go, and the whole view is
// published again. The feed and the runs are the session's, and stay.
const SNAPSHOT: SessionView = {
  ...BEFORE,
  seq: BEFORE.seq + 9,
  phase: 'act2.build',
  pending: [],
  decisions: [],
  transcripts: {
    ...BEFORE.transcripts,
    shell: BEFORE.transcripts.shell.map((message) =>
      message.status === 'streaming' ? { ...message, status: 'cancelled' as const } : message,
    ),
  },
};

// The stage's room for a session (screens/StageScreen.tsx).
function room(view: SessionView) {
  const step = stageStep(view);
  return boothInput({ view, config, mode: step === 'risks' ? 'meet' : step });
}

// What the room is told on the first view after a snapshot of the stream's: drawn from
// nothing, with what it last drew, and no arrival (components/Room3D/Room3D.tsx, toldBy).
const afterSnapshot = (last: SessionView, next: SessionView) =>
  directBooth(null, { ...room(next), arriving: false }, room(last));

const kinds = (commands: SceneCommand[]) => commands.map((command) => command.kind);
const capsules = (commands: SceneCommand[]) =>
  commands.flatMap((command) =>
    command.kind === 'capsule' ? [`${command.tone} ${command.outcome} ${command.id ?? ''}`] : [],
  );

describe('a snapshot in the middle of a session', () => {
  test('the director starts over on it: the room as it stands, the request that waited sent back, and no flight played again', () => {
    // As the room last drew it: a request at the door, the lamp amber, a plate of the visitor's.
    const drawn = room(BEFORE).state;
    expect(drawn.lamp).toBe('amber');
    expect(drawn.plates.some((plate) => plate.mine)).toBe(true);
    const commands = afterSnapshot(BEFORE, SNAPSHOT);
    // A snapshot first: at the build no piece is in, so no door, no lamp and no plate.
    const [sync] = commands;
    expect(sync.kind).toBe('boothSync');
    if (sync.kind !== 'boothSync') throw new Error('no snapshot');
    expect(sync.state.pieces).toEqual([]);
    expect(sync.state.plates).toEqual([]);
    expect(sync.state.lamp).toBe('off');
    // Nothing is left at the door: the room keeps its requests through a snapshot of the same
    // agent (scene/booth/index.ts), so the one that waited is sent back, once.
    expect(capsules(commands)).toEqual(['bad returns stopped-1']);
    // No flight is played again: no request sets off or is stopped for a line the feed holds,
    // the door does not flick, the guard's hand does not go up, and no lamp is lit amber.
    expect(kinds(commands).filter((kind) => ['denyAtDoor', 'flick', 'safe'].includes(kind))).toEqual(
      [],
    );
    expect(commands.some((command) => command.kind === 'lamp')).toBe(false);
    // The turn the room saw under way is over: the robot goes home, idle.
    expect(commands.slice(-2)).toEqual([
      { kind: 'walk', to: 'home' },
      { kind: 'mood', mood: 'idle' },
    ]);
    // Told again with nothing new, the room is told nothing.
    expect(directBooth(room(SNAPSHOT), room({ ...SNAPSHOT, seq: SNAPSHOT.seq + 1 }))).toEqual([]);
  });

  test('the scene has nothing at the door after it: the request that stood there goes back and is gone', () => {
    const scene = sceneRoom();
    const apply = (commands: SceneCommand[]) => commands.forEach((c) => scene.part.apply(c));
    const out = () => scene.anchors().capsules;
    // The room first shown with the request waiting: it stands at the door.
    apply(directBooth(null, room(BEFORE)));
    scene.settle();
    expect(out()).toHaveLength(1);
    expect(out()[0]).toMatchObject({ id: 'stopped-1', arrived: true });
    // The snapshot: the same agent, so the room's requests are not cleared by it; the
    // director's word sends the one that waited back, and it is gone.
    apply(afterSnapshot(BEFORE, SNAPSHOT));
    scene.run(4000);
    expect(out()).toEqual([]);
    expect(FULL.built).toBe(room(BEFORE).state.built);
  });

  test('what comes after it plays from it: the old lines stay unplayed, and the same ask is the door’s question anew', () => {
    // The next seal and its pieces, as views in which nothing of the feed is new.
    const sealed = { ...SNAPSHOT, phase: 'act2.run' as const, seq: SNAPSHOT.seq + 20 };
    const quiet = directBooth(room(SNAPSHOT), room(sealed));
    expect(capsules(quiet)).toEqual([]);
    expect(kinds(quiet).filter((kind) => ['denyAtDoor', 'flick'].includes(kind))).toEqual([]);
    // The fifth piece goes in again, and says so in the feed; then New host is asked again.
    const piece = feedLine('', {
      id: 'approvals-in',
      layer: 'approval',
      run: 2,
      sentence:
        'You at the door: from now on, a request to a host that no rule covers waits here for your decision.',
      event: { ...feedLine('').event, ts: at(3) - 10, kind: 'info', layer: 'approval' },
    });
    const again = sandbox(
      first(5),
      [
        { card: 'new_host', held: true },
        { card: 'weather', status: 'cancelled' },
        { card: 'new_host', status: 'streaming' },
      ],
      { feed: [stopped, letOut, piece] },
    );
    const asking = { ...again, id: BEFORE.id };
    const refused = feedLine(STOPPED_RAW, {
      ...stopped,
      id: 'stopped-3',
      run: 3,
      event: { ...stopped.event, ts: at(3) + 1 },
    });
    const commands = directBooth(room(asking), room({ ...asking, feed: [...asking.feed, refused] }));
    // The new request rides and holds: the old one, refused to the sandbox before, is not the
    // question, and nothing goes back in its name.
    expect(capsules(commands)).toEqual(['bad stopped stopped-3']);
  });

  test('the stage’s words take it as landed, and wait for a flight again after it', () => {
    landedView(BEFORE, false, 1);
    expect(landedView(SNAPSHOT, false, 2)).toBe(SNAPSHOT);
    expect(nextLanding(SNAPSHOT)).toBeNull();
    // A request that was on its way as the snapshot came is not waited for.
    forgetLanding();
    const asking = { ...BEFORE, feed: [stopped] };
    landedView(asking, false, 1);
    expect(landedView(BEFORE, false, 1)).not.toBe(BEFORE);
    expect(landedView(SNAPSHOT, false, 2)).toBe(SNAPSHOT);
    vi.advanceTimersByTime(5000);
    expect(landedView(SNAPSHOT, false, 2)).toBe(SNAPSHOT);
  });

  test('the technical strip says it in one row, and no line of the log or run twice', () => {
    // The page had the session from a snapshot at its load, and heard each line and run since
    // as an event; then the snapshot in the middle, which holds them all again.
    const loaded: SessionView = { ...BEFORE, feed: [], runs: [], pending: [], decisions: [] };
    const event = (after: number, type: string, data: unknown): TechEvent => ({
      type,
      data,
      at: (at(1) + after) * 1000,
    });
    const events = [
      event(-5, 'snapshot', loaded),
      event(0, 'run', BEFORE.runs[0]),
      event(1, 'feed', stopped),
      event(60, 'run', BEFORE.runs[1]),
      event(61, 'feed', letOut),
      event(70, 'phase', { phase: 'act2.build', from: 'act2.run' }),
      event(71, 'snapshot', SNAPSHOT),
    ];
    const texts = technicalRows(SNAPSHOT, [], events).map((row) => row.text);
    const times = (text: string) => texts.filter((each) => each === text).length;
    // Each line of the log once, and each run once, though the snapshot brought them again.
    expect(times(STOPPED_RAW)).toBe(1);
    expect(times(LET_OUT_RAW)).toBe(1);
    expect(times('run 1: new_host')).toBe(1);
    expect(times('run 2: weather')).toBe(1);
    // The snapshot itself is one row: the session, where it now stands. It comes last, after
    // the phase that took the session there.
    const session = `the lab: session ${SNAPSHOT.id.slice(0, 8)}, phase act2.build`;
    expect(times(`${session} (its fake: no openshell command runs; a command shown is the one the real lab runs, with the fake's values)`) + times(session)).toBe(1);
    expect(texts.at(-2)).toBe('phase act2.run -> act2.build');
    expect(texts.at(-1)?.startsWith(session)).toBe(true);
    // Nothing else is said twice either, but for what is said once of each state.
    const twice = texts.filter((text, i) => texts.indexOf(text) !== i);
    expect(twice).toEqual([]);
  });
});
