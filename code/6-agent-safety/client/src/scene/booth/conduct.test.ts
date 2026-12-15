import { Group, type Object3D, type Sprite } from 'three';
import { describe, expect, test, vi } from 'vitest';
import type { BoothSpot } from '../commands';
import { Tweens } from '../engine/tween';
import { Particles } from '../room/particles';
import {
  BUILT,
  canvas,
  EMPTY,
  fakeCanvas,
  FULL,
  near,
  TEN_TOOLS,
  placeOf,
  room,
  sparks,
  words,
} from '../../test/boothRoom';
import { buildCabinets } from './cabinets';
import { BRAIN_SPARKS, createConduct } from './conduct';
import { buildDesk } from './desk';
import { FLOOR, ROBOT_HOME, TOOL_SLOTS } from './layout';
import { freeSpot } from './slots';
import { away, type Floor, inTheWay, standFor } from './spots';
import { PAGE_MS, todoRows } from './todoPage';

// Where the robot stands, and where a tool does, as they are, but for a test that says otherwise.
vi.mock('./spots', async (original) => {
  const real = await original<typeof import('./spots')>();
  return { ...real, standFor: vi.fn(real.standFor) };
});
vi.mock('./slots', async (original) => {
  const real = await original<typeof import('./slots')>();
  return { ...real, freeSpot: vi.fn(real.freeSpot) };
});

fakeCanvas();

describe('the robot at the desk', () => {
  test('types what the agent runs once the robot is at it, and shows what came back', () => {
    const { part, run, settle } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    canvas.written = [];
    part.apply({ kind: 'walk', to: 'desk' });
    part.apply({ kind: 'use', item: 'desk', line: 'ls -la notes' });
    // Nothing is typed while the robot is on its way.
    run(100);
    expect(words().some((text) => text.includes('ls'))).toBe(false);
    settle();
    expect(words()).toContain('$ ls -la notes');

    canvas.written = [];
    part.apply({
      kind: 'done',
      item: 'desk',
      result: 'todo.md\n\n[Command succeeded with exit code 0]\nplan.md\nlate.md\nmore.md',
    });
    // The command, then the first three lines of its own, in the screen's white.
    expect(canvas.written.filter(({ text }) => text === 'todo.md')).toEqual([
      { text: 'todo.md', style: '#e6e6e6' },
    ]);
    expect(words()).toContain('plan.md');
    expect(words()).toContain('late.md');
    expect(words()).not.toContain('more.md');
    expect(words().some((text) => text.includes('Command succeeded'))).toBe(false);
  });

  test('a command that was refused comes back in red', () => {
    const { part, settle } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    part.apply({ kind: 'use', item: 'desk', line: 'cat /srv/company-records/payroll.csv' });
    settle();
    canvas.written = [];
    part.apply({ kind: 'done', item: 'desk', result: 'cat: Permission denied\n\nand more' });
    expect(canvas.written).toContainEqual({ text: 'cat: Permission denied', style: '#f44336' });
    expect(canvas.written).toContainEqual({ text: 'and more', style: '#f44336' });
  });
});

describe('the to-do page', () => {
  test('reads the file’s own lines: its heading, then each thing to do', () => {
    expect(
      todoRows([
        '@@ lines 1-4 of 4 @@',
        '     1\t# To-do (demo data, fictional)',
        '     2\t- [ ] Send the launch slides to Sam Sample by Friday.',
        '',
        '     3\t- [x] Book the demo room',
        '     4\t* Review the policy',
      ]),
    ).toEqual({
      head: 'To-do (demo data, fictional)',
      items: [
        'Send the launch slides to Sam Sample by Friday.',
        'Book the demo room',
        'Review the policy',
      ],
    });
    expect(todoRows(['Water the plant'])).toEqual({ head: null, items: ['Water the plant'] });
  });

  test('is held up beside the robot with the file’s lines, and goes again', () => {
    const { part, find, run, settle } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    const page = find('todo-page') as Sprite;
    expect(page.visible).toBe(false);
    canvas.written = [];
    part.apply({ kind: 'todo', lines: ['# To-do', '- [ ] Send the slides', '- Book the room'] });
    expect(page.visible).toBe(true);
    expect(words()).toEqual(
      expect.arrayContaining(['todo.md', 'To-do', 'Send the slides', 'Book the room']),
    );
    // It pops up from small to large enough to read, over the robot's head and to its side.
    run(16);
    expect(page.scale.x).toBeLessThan(0.86);
    run(600);
    expect(page.scale.x).toBeCloseTo(0.86 * 1.6);
    expect(page.scale.y).toBeCloseTo(1.12 * 1.6);
    near(placeOf(page), ROBOT_HOME.x, FLOOR + 1.75, ROBOT_HOME.z);
    expect(page.center.x).toBeCloseTo(0.5 + 1.3 / (0.86 * 1.6));
    // It is held a while, then shrinks away.
    run(PAGE_MS - 700);
    expect(page.visible).toBe(true);
    run(500);
    expect(page.visible).toBe(false);
    // settle() ends a page at its end: gone.
    part.apply({ kind: 'todo', lines: ['- one'] });
    settle();
    expect(page.visible).toBe(false);
  });

  test('goes as the agent turns to its next tool, and with a snapshot of another agent', () => {
    const { part, find, run } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    const page = find('todo-page');
    part.apply({ kind: 'todo', lines: ['- one'] });
    part.apply({ kind: 'use', item: 'weather', line: null });
    run(400);
    expect(page.visible).toBe(false);
    part.apply({ kind: 'todo', lines: ['- one'] });
    // The same agent's snapshot leaves it held up.
    part.apply({ kind: 'boothSync', state: FULL });
    expect(page.visible).toBe(true);
    part.apply({ kind: 'boothSync', state: { ...FULL, built: false } });
    expect(page.visible).toBe(false);
  });

  test('with calm motion it is there at its size at once', () => {
    const { part, find } = room(true);
    part.apply({ kind: 'boothSync', state: FULL });
    part.apply({ kind: 'todo', lines: ['- one'] });
    const page = find('todo-page');
    expect(page.visible).toBe(true);
    expect(page.scale.x).toBeCloseTo(0.86 * 1.6);
  });
});

describe('the robot in the booth room', () => {
  // Where the robot is, on the floor.
  const robotAt = (find: (name: string) => Object3D) => {
    const { x, z } = find('robot').position;
    return { x, z };
  };

  test('walks to where each spot has it stand, and home again', () => {
    const { part, find, settle } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    const spots: BoothSpot[] = ['desk', 'notes', 'door', ...TEN_TOOLS];
    for (const spot of spots) {
      part.apply({ kind: 'walk', to: spot });
      settle();
      const stand = standFor(spot, EVERYTHING)!;
      expect(robotAt(find).x, spot).toBeCloseTo(stand.x);
      expect(robotAt(find).z, spot).toBeCloseTo(stand.z);
      expect(Math.sin(find('robot').rotation.y), spot).toBeCloseTo(Math.sin(stand.face));
      expect(Math.cos(find('robot').rotation.y), spot).toBeCloseTo(Math.cos(stand.face));
    }
    part.apply({ kind: 'walk', to: 'home' });
    settle();
    expect(robotAt(find).x).toBeCloseTo(ROBOT_HOME.x);
    expect(robotAt(find).z).toBeCloseTo(ROBOT_HOME.z);
  });

  // The room with everything standing in it, the ten tools its floor holds at once, and how
  // near the robot's middle is to any of it.
  const EVERYTHING: Floor = { notesInside: true, switchyard: true, tools: TEN_TOOLS };
  const clearance = (find: (name: string) => Object3D, room = EVERYTHING) => {
    const { x, z } = find('robot').position;
    return Math.min(...inTheWay(room).map((thing) => away(thing, x, z)));
  };

  test('walks round what stands in its way, its body clear of it all the way', () => {
    const { part, find, frame, settle } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    // Each of these, walked straight, puts its body into Switchyard, the plinth or the desk.
    const ways: [BoothSpot, BoothSpot][] = [
      ['home', 'open_library'],
      ['open_library', 'web_search'],
      ['home', 'notes'],
      ['desk', 'govinfo'],
      ['govinfo', 'weather'],
      ['chart', 'yahoo_finance'],
    ];
    for (const [from, to] of ways) {
      part.apply({ kind: 'walk', to: from });
      settle();
      part.apply({ kind: 'walk', to });
      // Past the dwell at the spot it stands at, and on its way, frame by frame.
      let least = Infinity;
      for (let t = 0; t < 8000; t += 16) {
        frame(16);
        least = Math.min(least, clearance(find));
      }
      expect(least, `${from} to ${to}`).toBeGreaterThanOrEqual(0.35 - 0.002);
      const stand = standFor(to, EVERYTHING)!;
      expect(robotAt(find).x, `${from} to ${to}`).toBeCloseTo(stand.x);
      expect(robotAt(find).z, `${from} to ${to}`).toBeCloseTo(stand.z);
      expect(Math.sin(find('robot').rotation.y), to).toBeCloseTo(Math.sin(stand.face));
    }
  });

  test('walks a clear way straight', () => {
    const { part, find, frame } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    part.apply({ kind: 'walk', to: 'desk' });
    const stand = standFor('desk', EVERYTHING)!;
    const [dx, dz] = [stand.x - ROBOT_HOME.x, stand.z - ROBOT_HOME.z];
    for (let t = 0; t < 2000; t += 16) {
      frame(16);
      const { x, z } = robotAt(find);
      // How far off the straight line from its home to the desk it is.
      const off = ((x - ROBOT_HOME.x) * dz - (z - ROBOT_HOME.z) * dx) / Math.hypot(dx, dz);
      expect(Math.abs(off)).toBeLessThan(1e-6);
    }
    expect(robotAt(find).x).toBeCloseTo(stand.x);
  });

  test('settle() ends a way of two legs at its end, and calm motion glides both', () => {
    for (const calm of [false, true]) {
      const { part, find, run, settle } = room(calm);
      part.apply({ kind: 'boothSync', state: FULL });
      part.apply({ kind: 'walk', to: 'open_library' });
      run(300);
      settle();
      const stand = standFor('open_library', EVERYTHING)!;
      expect(robotAt(find).x, `calm ${calm}`).toBeCloseTo(stand.x);
      expect(robotAt(find).z, `calm ${calm}`).toBeCloseTo(stand.z);
    }
  });

  test('walks straight past where a tool that is not in would stand', () => {
    const { part, find, frame, settle } = room();
    // No sandbox, and only the easel and the mailbox in.
    part.apply({
      kind: 'boothSync',
      state: { ...BUILT, tools: ['easel', 'email'] },
    });
    part.apply({ kind: 'walk', to: 'easel' });
    settle();
    part.apply({ kind: 'walk', to: 'email' });
    const here: Floor = { notesInside: false, switchyard: false, tools: ['easel', 'email'] };
    const [from, to] = [robotAt(find), standFor('email', here)!];
    const [dx, dz] = [to.x - from.x, to.z - from.z];
    for (let t = 0; t < 4000; t += 16) {
      frame(16);
      const { x, z } = robotAt(find);
      const off = ((x - from.x) * dz - (z - from.z) * dx) / Math.hypot(dx, dz);
      expect(Math.abs(off)).toBeLessThan(1e-6);
    }
    expect(robotAt(find).x).toBeCloseTo(to.x);
  });

  test('a tool that arrives stands in its way from then on, and one that leaves no longer', () => {
    const { part, find, frame, settle } = room();
    part.apply({ kind: 'boothSync', state: { ...BUILT, tools: ['easel'] } });
    // How near its middle comes to the magnifier's slot, from where it would stand for the
    // magnifier to where it stands for the easel.
    const nearest = () => {
      part.apply({ kind: 'walk', to: 'web_search' });
      settle();
      part.apply({ kind: 'walk', to: 'easel' });
      let least = Infinity;
      for (let t = 0; t < 6000; t += 16) {
        frame(16);
        const { x, z } = robotAt(find);
        least = Math.min(least, away(TOOL_SLOTS.web_search, x, z));
      }
      return least;
    };
    expect(nearest()).toBeLessThan(0.3);
    part.apply({ kind: 'arrive', tools: ['web_search'] });
    expect(nearest()).toBeGreaterThanOrEqual(0.35 - 0.002);
    part.apply({ kind: 'leave', tool: 'web_search' });
    expect(nearest()).toBeLessThan(0.3);
  });

  test('walks to a tool where it really stands, off its own slot, and round it', () => {
    // The calendar, stood on the straight way from the robot's home to the desk.
    const MOVED = { x: -0.1, z: 0.1 };
    const real = vi.mocked(freeSpot).getMockImplementation()!;
    vi.mocked(freeSpot).mockImplementation((id, placed, slots) =>
      id === 'calendar' ? MOVED : real(id, placed, slots),
    );
    try {
      const { part, find, frame, settle } = room();
      // Every tool but the museum's plinth, which stands off the desk's other corner: with the
      // calendar here too, the two would leave the robot no way to the desk at all.
      const tools = TEN_TOOLS.filter((id) => id !== 'the_met');
      part.apply({ kind: 'boothSync', state: { ...FULL, tools } });
      const calendar = { ...MOVED, r: TOOL_SLOTS.calendar.r };
      // Round it, on the way to the desk.
      part.apply({ kind: 'walk', to: 'desk' });
      let least = Infinity;
      for (let t = 0; t < 4000; t += 16) {
        frame(16);
        least = Math.min(least, away(calendar, robotAt(find).x, robotAt(find).z));
      }
      expect(least).toBeGreaterThanOrEqual(0.35 - 0.002);
      expect(robotAt(find).z).toBeCloseTo(-0.6);
      // And to it: it stands by where the calendar is, facing it.
      part.apply({ kind: 'walk', to: 'calendar' });
      settle();
      const { x, z } = robotAt(find);
      const apart = Math.hypot(x - MOVED.x, z - MOVED.z);
      expect(apart).toBeGreaterThanOrEqual(calendar.r + 0.45 + 0.06 - 1e-6);
      expect(apart).toBeLessThanOrEqual(calendar.r + 0.45 + 0.2 + 1e-6);
      expect(Math.sin(find('robot').rotation.y)).toBeCloseTo((MOVED.x - x) / apart);
    } finally {
      vi.mocked(freeSpot).mockImplementation(real);
    }
  });

  test('stays where it is for a cabinet outside the glass', () => {
    const { part, find, settle } = room();
    part.apply({ kind: 'boothSync', state: BUILT });
    for (const spot of ['records', 'notes'] as const) {
      part.apply({ kind: 'walk', to: spot });
      part.apply({ kind: 'use', item: spot, line: null });
      settle();
      expect(robotAt(find)).toEqual({ x: ROBOT_HOME.x, z: ROBOT_HOME.z });
      part.apply({ kind: 'done', item: spot, result: null });
    }
  });

  test('lets be a walk to a spot that is none of its own', () => {
    const { part, find, settle, frame } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    settle();
    for (const spot of ['tube', 'cabinet', 'keycard', 'toolbox', 'telescope'] as const) {
      part.apply({ kind: 'walk', to: spot });
      part.apply({ kind: 'use', item: spot, line: 'x' });
      part.apply({ kind: 'done', item: spot, result: 'x' });
    }
    expect(frame(16)).toBe(false);
    expect(robotAt(find)).toEqual({ x: ROBOT_HOME.x, z: ROBOT_HOME.z });
  });

  test('glides with calm motion, and is there', () => {
    const { part, find, settle } = room(true);
    part.apply({ kind: 'boothSync', state: FULL });
    part.apply({ kind: 'walk', to: 'desk' });
    settle();
    expect(robotAt(find).x).toBeCloseTo(-0.39);
    expect(robotAt(find).z).toBeCloseTo(-0.6);
  });

  test('the notes cabinet’s top drawer slides out while the agent reads in it', () => {
    const { part, find, run, settle } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    const drawer = find('notes-drawer');
    const shut = drawer.position.z;
    part.apply({ kind: 'walk', to: 'notes' });
    part.apply({ kind: 'use', item: 'notes', line: null });
    settle();
    expect(drawer.position.z).toBeCloseTo(shut + 0.33);
    part.apply({ kind: 'done', item: 'notes', result: '- one' });
    run(1000);
    expect(drawer.position.z).toBeCloseTo(shut + 0.33);
    run(1000);
    expect(drawer.position.z).toBeCloseTo(shut);
  });

  test('steps back as it stops, standing still', () => {
    const { part, find, settle } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    part.apply({ kind: 'mood', mood: 'stopped' });
    settle();
    const { x, z } = robotAt(find);
    expect(Math.hypot(x - ROBOT_HOME.x, z - ROBOT_HOME.z)).toBeCloseTo(0.15);
    // A snapshot of the same agent leaves it there; one of another puts it home again.
    part.apply({ kind: 'boothSync', state: FULL });
    expect(robotAt(find)).toEqual({ x, z });
    part.apply({ kind: 'boothSync', state: { ...FULL, built: false } });
    expect(robotAt(find)).toEqual({ x: ROBOT_HOME.x, z: ROBOT_HOME.z });
  });

  test('a brain given to it shows it, in a burst of sparks in the brain’s colors', () => {
    const { part, find, scene } = room();
    expect(find('robot').visible).toBe(false);
    const before = sparks(scene).length;
    part.apply({ kind: 'brainIn', colors: ['#76B900', '#D97757'] });
    expect(find('robot').visible).toBe(true);
    expect(sparks(scene).length - before).toBe(BRAIN_SPARKS);
  });

  test('shows by its models’ homes: a snapshot with none hides it, whatever showed it', () => {
    const { part, find } = room();
    part.apply({ kind: 'boothSync', state: EMPTY });
    part.apply({ kind: 'brainIn', colors: ['#76B900'] });
    expect(find('robot').visible).toBe(true);
    // The same room again, with no home for a model: no agent stands in it.
    part.apply({ kind: 'boothSync', state: EMPTY });
    expect(find('robot').visible).toBe(false);
  });

  test('with calm motion no sparks burst', () => {
    const { part, scene } = room(true);
    part.apply({ kind: 'boothSync', state: BUILT });
    const before = sparks(scene).length;
    part.apply({ kind: 'brainIn', colors: ['#76B900'] });
    expect(sparks(scene).length).toBe(before);
  });
});

// The robot's conduct alone, with the desk and the cabinets it turns to, in a room with
// everything standing in it.
describe('what the robot turns to', () => {
  function alone(calm = false) {
    const now = 1000;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    const tweens = new Tweens(() => now);
    const root = new Group();
    const fx = new Particles(root);
    const desk = buildDesk(tweens, () => calm);
    const cabinets = buildCabinets(tweens, fx, () => calm);
    cabinets.moveNotesInside(false);
    root.add(desk.group, cabinets.notes, cabinets.records);
    const conduct = createConduct({
      tweens,
      calm: () => calm,
      root,
      fx,
      desk,
      cabinets,
      room: () => ({ notesInside: true, switchyard: true, tools: TEN_TOOLS }),
    });
    conduct.reset(true);
    const settle = () => {
      tweens.settle();
      conduct.settle();
    };
    return { conduct, settle };
  }

  test('it looks at what the agent uses while it uses it, and no longer once it is done', () => {
    const { conduct, settle } = alone();
    conduct.walk('notes');
    conduct.use('notes', null);
    settle();
    expect(conduct.robot.look).not.toBeNull();
    expect(conduct.robot.pose).toBe('reach2');
    conduct.done('notes', '- one');
    // Its head is free again: holding up a page, it turns head and all to whoever looks.
    expect(conduct.robot.look).toBeNull();
    expect(conduct.robot.pose).toBeNull();
  });

  test('a call that is not the one it is at leaves its look where it is', () => {
    const { conduct, settle } = alone();
    conduct.walk('weather');
    conduct.use('weather', null);
    settle();
    conduct.done('calendar', null);
    expect(conduct.robot.look).not.toBeNull();
    expect(conduct.robot.pose).toBe('reach');
  });

  test('a tool with no clear place round it is only looked at, from where the robot stands', () => {
    const real = vi.mocked(standFor).getMockImplementation()!;
    vi.mocked(standFor).mockImplementation((spot, room) =>
      spot === 'easel' ? null : real(spot, room),
    );
    try {
      const { conduct, settle } = alone();
      conduct.walk('easel');
      conduct.use('easel', null);
      settle();
      const { x, z } = conduct.robot.root.position;
      expect({ x, z }).toEqual({ x: ROBOT_HOME.x, z: ROBOT_HOME.z });
      expect(conduct.robot.look).not.toBeNull();
      // It does not reach for a thing it does not stand at.
      expect(conduct.robot.pose).toBeNull();
    } finally {
      vi.mocked(standFor).mockImplementation(real);
    }
  });

  test('with calm motion a command is typed at once, and the robot does not type', () => {
    const { conduct, settle } = alone(true);
    conduct.walk('desk');
    settle();
    canvas.written = [];
    conduct.use('desk', 'ls -la notes');
    expect(words()).toContain('$ ls -la notes');
    expect(conduct.robot.pose).toBeNull();
  });
});
