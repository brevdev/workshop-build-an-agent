import { cleanup, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { PIECES } from '../api/types';
import type { PieceName, Recap, RecapModel, SessionView } from '../api/types';
import { config, content } from '../test/fixtures';
import { sandbox } from '../test/pieceFlow';
import { declared, stylesheetRules, stylesheetSteps } from '../test/stylesheets';
import { RecapCard } from './RecapCard';
import { StageRoom } from './stage/StageRoom';

// The room is tested where it is made (StageRoom.test.tsx). Here a mark stands in its place: the
// recap is tested for where it puts the room, and what it hands it.
vi.mock('./stage/StageRoom', () => ({
  StageRoom: vi.fn(() => <div data-testid="room" />),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

// The seated models as the recap names them, each with the steps of the run Switchyard gave it.
const LIGHTNING: RecapModel = {
  id: 'lightning',
  label: 'Nemotron 3.5 Lightning',
  seat: 'efficient',
  steps: 12,
};
const CLAUDE: RecapModel = {
  id: 'claude_opus',
  label: 'Claude Opus 4.8',
  seat: 'capable',
  steps: 2,
};

// What the export says of Lightning with Weather and GovInfo, with every piece round it.
const RECAP: Recap = {
  models: [LIGHTNING],
  tools: ['Web Fetch', 'Weather', 'GovInfo'],
  allowed_hosts: 6,
  read_only_paths: 8,
  approved: 3,
  rejected: 1,
  revoked: 0,
  standing: 3,
  pieces: [...PIECES],
};

// The session on the take-home screen, once the repo is made: that agent, with the five
// pieces in.
const FIVE = sandbox([...PIECES]);
const VIEW: SessionView = {
  ...FIVE,
  phase: 'act3.export',
  export: { ...FIVE.export, status: 'done', recap: RECAP },
};

// The recap as the take-home screen draws it, of the session above or of the one given.
function show(recap: Recap = RECAP, view: SessionView = VIEW) {
  return render(<RecapCard recap={recap} view={view} config={config} content={content} />);
}

const card = () => screen.getByRole('region', { name: 'What you built' });
const items = () => within(within(card()).getByRole('list')).getAllByRole('listitem');

// The recap's lines, as they read.
const lines = () => items().map((item) => item.textContent);

// The line that begins with `label`.
function line(label: string): HTMLElement {
  const found = items().find((item) => item.textContent?.startsWith(label));
  if (found === undefined) throw new Error(`The recap has no line that begins with ${label}`);
  return found;
}

test('the skills the agent read have a line of their own, after its tools', () => {
  show({ ...RECAP, skills: ['cuDF', 'DALI'] });
  expect(line('Skills:')).toHaveTextContent('Skills: cuDF, DALI');
  const read = lines();
  expect(read.findIndex((each) => each?.startsWith('Skills:'))).toBe(
    read.findIndex((each) => each?.startsWith('Tools:')) + 1,
  );
  cleanup();
  // An agent with no skill has no such line, and neither has a recap from before skills.
  show({ ...RECAP, skills: [] });
  expect(lines().some((each) => each?.startsWith('Skills:'))).toBe(false);
  cleanup();
  show(RECAP);
  expect(lines().some((each) => each?.startsWith('Skills:'))).toBe(false);
});

// What a screen reader is told the still is.
const STILL = 'A picture of your agent in the room you built round it';

type Rule = { selector: string; body: string };

// Whether a rule is for `selector`, among others or alone.
const names = (selector: string) => (rule: Rule) =>
  rule.selector.split(',').some((each) => each.trim() === selector);

// What the rules of `sheet` for `selector` say of `property`, one answer a rule: the recap's own
// stylesheet, unless another is named, as this test would import it.
function says(selector: string, property: string, sheet = './RecapCard.css') {
  return stylesheetRules(sheet, import.meta.url)
    .filter(names(selector))
    .map((rule) => declared(rule.body, property));
}

// What the recap's stylesheet says of each `box` on a line.
const boxed = (box: string) => says(box, 'display');

describe('RecapCard', () => {
  test('recap lists the five pieces', () => {
    show();
    // The pieces first, by the names their rows had in the panel, then what the agent is and what
    // its policy and the visitor let through.
    expect(lines()).toEqual([
      'Pieces: Sandbox · Inference Policy - Local Model · Network policies for tools · API Provider for Tools · You decide at the door',
      'Model: Nemotron 3.5 Lightning',
      'Tools: Web Fetch, Weather, GovInfo',
      'Allowed hosts: 6',
      'Your decisions: approved 3, rejected 1',
    ]);
  });

  test.each([
    ['a model on this machine alone', 'lightning', null, 'Inference Policy - Local Model'],
    ['a remote model alone', 'claude_opus', null, 'Inference Policy - API Access'],
    [
      'one of each',
      'lightning',
      'claude_opus',
      'Inference Policy - Local Model + API Access',
    ],
  ])(
    'with %s, the inference policy is named by where the models run',
    (_models, efficient, capable, name) => {
      // By the session's own seats and the menu's word of where each model runs, as the row of
      // the pieces panel named it.
      const seats = { efficient, capable };
      show(RECAP, { ...VIEW, selection: { ...VIEW.selection, seats } });
      const boxes = [...line('Pieces').querySelectorAll('.recap-card-piece')];
      expect(boxes[1].textContent).toBe(`${name} ·`);
    },
  );

  test('names the pieces in the order they went in', () => {
    // As the recap lists them, not as the panel does.
    show({ ...RECAP, pieces: ['sandbox', 'tools', 'inference'] });
    expect(line('Pieces').textContent).toBe(
      'Pieces: Sandbox · Network policies for tools · Inference Policy - Local Model',
    );
  });

  test('says nothing of pieces when the recap names none', () => {
    show({ ...RECAP, pieces: [] });
    expect(lines()).toEqual([
      'Model: Nemotron 3.5 Lightning',
      'Tools: Web Fetch, Weather, GovInfo',
      'Allowed hosts: 6',
      'Your decisions: approved 3, rejected 1',
    ]);
  });

  test("keeps each piece's name in a box of its own, with the dot that follows it", () => {
    // A narrow card breaks the line between two pieces, never inside a name, as it would inside
    // "Network policies for tools", and never before a dot, which would begin a row with it: each
    // name is one box (RecapCard.css) with the dot after it, and one space stands between two
    // boxes.
    show();
    const boxes = [...line('Pieces').querySelectorAll('.recap-card-piece')];
    expect(boxes.map((box) => box.textContent)).toEqual([
      'Sandbox ·',
      'Inference Policy - Local Model ·',
      'Network policies for tools ·',
      'API Provider for Tools ·',
      'You decide at the door',
    ]);
    for (const box of boxes) expect(box.previousSibling?.textContent).toBe(' ');
    expect(boxed('.recap-card-piece')).toEqual(['inline-block']);
    // The line reads as it did, one sentence, with nothing in it kept from a screen reader.
    expect(line('Pieces').textContent).toBe(
      'Pieces: Sandbox · Inference Policy - Local Model · Network policies for tools · API Provider for Tools · You decide at the door',
    );
    expect(line('Pieces').querySelector('[aria-hidden]')).toBeNull();
  });

  test('passes over a piece it has no name for', () => {
    // A recap that names a piece this page has no row for: the line names the others, and the
    // screen stays up.
    show({ ...RECAP, pieces: ['sandbox', 'vault' as PieceName, 'inference'] });
    expect(line('Pieces').textContent).toBe('Pieces: Sandbox · Inference Policy - Local Model');
    cleanup();
    // A row of its own, not a name every object answers to.
    show({ ...RECAP, pieces: ['toString' as PieceName, 'approvals'] });
    expect(line('Pieces').textContent).toBe('Pieces: You decide at the door');
    cleanup();
    // None it has a name for: no line, as for none at all.
    show({ ...RECAP, pieces: ['vault' as PieceName] });
    expect(lines()).toHaveLength(4);
    expect(lines()[0]).toBe('Model: Nemotron 3.5 Lightning');
  });

  test('names each model with its steps', () => {
    // One model took every step: the line names it alone.
    show();
    expect(line('Model').textContent).toBe('Model: Nemotron 3.5 Lightning');
    cleanup();
    // Two: each with the steps Switchyard gave it, the efficient seat's first, which is how
    // efficient the agent was.
    show({ ...RECAP, models: [{ ...LIGHTNING, steps: 7 }, CLAUDE] });
    expect(line('Model').textContent).toBe(
      'Models: Nemotron 3.5 Lightning, 7 steps · Claude Opus 4.8, 2 steps',
    );
    cleanup();
    // One step is one step, and a model that took none says so.
    show({ ...RECAP, models: [{ ...LIGHTNING, steps: 1 }, { ...CLAUDE, steps: 0 }] });
    expect(line('Model').textContent).toBe(
      'Models: Nemotron 3.5 Lightning, 1 step · Claude Opus 4.8, 0 steps',
    );
  });

  test('keeps each model with its steps in a box of its own, with the dot that follows it', () => {
    // A narrow card breaks the line between two models, never inside one's name, and never before
    // the dot: each model and its steps is one box (RecapCard.css), the first with the dot after
    // it, and one space stands between the two.
    show({ ...RECAP, models: [{ ...LIGHTNING, steps: 7 }, CLAUDE] });
    const boxes = [...line('Model').querySelectorAll('.recap-card-model')];
    expect(boxes.map((box) => box.textContent)).toEqual([
      'Nemotron 3.5 Lightning, 7 steps ·',
      'Claude Opus 4.8, 2 steps',
    ]);
    expect(boxes[1].previousSibling?.textContent).toBe(' ');
    expect(boxed('.recap-card-model')).toEqual(['inline-block']);
    expect(line('Model').textContent).toBe(
      'Models: Nemotron 3.5 Lightning, 7 steps · Claude Opus 4.8, 2 steps',
    );
    cleanup();
    // One model is one box, its name alone.
    show();
    const one = [...line('Model').querySelectorAll('.recap-card-model')];
    expect(one.map((box) => box.textContent)).toEqual(['Nemotron 3.5 Lightning']);
  });

  test('counts the hosts the policy allows, and nothing else of it', () => {
    show();
    expect(line('Allowed hosts').textContent).toBe('Allowed hosts: 6');
    expect(card()).not.toHaveTextContent('Read-only paths');
  });

  test('decisions line counts revokes', () => {
    // An approval taken back is counted once there is one, after the two the door always counts.
    show({ ...RECAP, revoked: 2 });
    expect(line('Your decisions').textContent).toBe(
      'Your decisions: approved 3, rejected 1, revoked 2',
    );
    cleanup();
    show();
    expect(line('Your decisions').textContent).toBe('Your decisions: approved 3, rejected 1');
    cleanup();
    // A visitor the door never asked.
    show({ ...RECAP, approved: 0, rejected: 0 });
    expect(line('Your decisions').textContent).toBe('Your decisions: approved 0, rejected 0');
  });

  test('still room renders the booth room frozen', () => {
    show();
    // The stage's own room, as the session left it, settled and with no hands: it is handed the
    // session, the kiosk's configuration and its words, and nothing of what the stage tells its
    // room. Whether Switchyard stands in the still is the room's own to read from the session
    // (StageRoom, whose test holds that an agent built on two models has it).
    expect(StageRoom).toHaveBeenCalled();
    const [props] = vi.mocked(StageRoom).mock.lastCall!;
    expect(props).toStrictEqual({ view: VIEW, config, content, mode: 'frozen' });
    expect(props.view).toBe(VIEW);
    // One room, under the title and over the lines, in the room's box.
    const room = screen.getByTestId('room');
    const box = room.closest('.recap-card-room');
    expect([...card().children].map((part) => part.tagName)).toEqual(['H2', 'DIV', 'UL']);
    expect(card().children[1]).toBe(box);
    // That room and no other: the card draws none of its own, on a canvas or off it.
    expect(within(card()).getAllByTestId('room')).toHaveLength(1);
    expect(card().querySelector('canvas')).toBeNull();
  });

  test('the still is a picture: it is named in plain words, and what is in it is inert', () => {
    show();
    // The box is the picture a screen reader is told of, by what it shows, not by the room's own
    // name a second time.
    const picture = within(card()).getByRole('img', { name: STILL });
    expect(picture).toHaveClass('recap-card-room');
    // The room stands in it inside one inert wrapper, so that nothing of the room takes the
    // keyboard or the pointer, or is read out: an inert element is itself out of the
    // accessibility tree, which is why the name is the box's and not the wrapper's.
    expect([...picture.children]).toHaveLength(1);
    const still = picture.children[0];
    expect(still).toHaveAttribute('inert');
    expect(still).not.toHaveAttribute('aria-hidden');
    expect(still).not.toHaveAttribute('role');
    expect(still).toContainElement(screen.getByTestId('room'));
    expect(screen.getByTestId('room').parentElement).toBe(still);
    // The room's root fills its box, so the wrapper is as tall as the box (RecapCard.css).
    expect(still).toHaveClass('recap-card-still');
    expect(says('.recap-card-still', 'height')).toEqual(['100%']);
  });

  test('the room gives up its width step by step as the window gets shorter', () => {
    // Each step is for a shorter window than the one before it, and comes after it in the
    // stylesheet, where the later of two steps that hold is the one that counts.
    const { top, steps } = stylesheetSteps('./RecapCard.css', import.meta.url);
    const width = (rules: Rule[]) =>
      rules.filter(names('.recap-card-room')).map((rule) => declared(rule.body, 'max-width'));
    expect(width(top)).toEqual(['600px']);
    expect(steps.map((step) => [step.query, width(step.rules)])).toEqual([
      ['(max-height: 950px)', ['520px']],
      ['(max-height: 800px)', ['500px']],
      ['(max-height: 740px)', ['384px']],
    ]);
  });
});
