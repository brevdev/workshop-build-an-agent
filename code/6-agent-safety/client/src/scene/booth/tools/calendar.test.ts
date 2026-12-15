import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { alone, type Drawn, drawNothing } from '../../../test/boothTools';
import { buildCalendar, parseDay } from './calendar';

let drawn: Drawn;

beforeEach(() => {
  drawn = drawNothing();
  // The calendar's front page is today's: a Monday.
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 9, 12) });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

// Thursday the 5th, as the calendar tool lists it.
const THURSDAY = [
  'Thursday 2026-11-05:',
  '- 09:00-09:15 Standup (Room Kepler) [id: standup-2026-11-05]',
  '- 13:00-14:00 Design review [id: review-2026-11-05]',
  '- 16:30-17:00 Demo dry run (Booth) [id: demo-2026-11-05]',
].join('\n');
const TURNED = -(Math.PI + 0.85);

describe('the calendar', () => {
  test('its front page is today’s', () => {
    alone(buildCalendar);
    expect(drawn.written).toEqual(['NOVEMBER', '9', 'Monday']);
  });

  test('a day is read as the calendar tool lists it', () => {
    expect(parseDay(THURSDAY)).toEqual({
      weekday: 'Thursday',
      y: 2026,
      mo: 11,
      d: 5,
      meetings: [
        { start: '09:00', title: 'Standup', id: 'standup-2026-11-05' },
        { start: '13:00', title: 'Design review', id: 'review-2026-11-05' },
        { start: '16:30', title: 'Demo dry run', id: 'demo-2026-11-05' },
      ],
    });
    expect(parseDay('Saturday 2026-11-07:\nNo events.')?.meetings).toEqual([]);
    expect(parseDay('The calendar service refused the request.')).toBeNull();
    expect(parseDay('')).toBeNull();
  });

  test('pages flip to the day the agent listed, with its first two meetings', () => {
    const { tool, run, sparks } = alone(buildCalendar);
    drawn.written = [];
    tool.use();
    expect(run(50)).toBe(false);
    tool.result({ kind: 'calendar', day: THURSDAY, refused: false });
    // The front page becomes the day before, and the page behind it the day.
    expect(drawn.written).toEqual([
      'NOVEMBER',
      '4',
      'Wednesday',
      'NOVEMBER',
      '5',
      'Thursday',
      '9:00 Standup',
      '13:00 Design review',
    ]);
    expect(sparks.map((s) => s.n)).toEqual([8]);
    run(310);
    expect(tool.flip.rotation.x).toBeLessThan(0);
    expect(tool.flip.rotation.x).toBeGreaterThan(TURNED);
    run(310);
    expect(tool.flip.rotation.x).toBeCloseTo(TURNED);
    expect(run(20)).toBe(false);
  });

  test('a page already turned comes back to the front before it turns to the next day', () => {
    const { tool, run } = alone(buildCalendar);
    tool.result({ kind: 'calendar', day: THURSDAY, refused: false });
    run(620);
    drawn.written = [];
    tool.result({ kind: 'calendar', day: 'Friday 2026-11-06:\nNo events.', refused: false });
    // The front page is drawn at once, out of sight; the day behind it only once it is covered.
    expect(drawn.written).toEqual(['NOVEMBER', '5', 'Thursday']);
    run(300);
    expect(tool.flip.rotation.x).toBeCloseTo(0);
    expect(drawn.written.slice(3)).toEqual(['NOVEMBER', '6', 'Friday', 'no meetings']);
    run(620);
    expect(tool.flip.rotation.x).toBeCloseTo(TURNED);
  });

  test('the refused cancel lights the meeting’s row red', () => {
    const { tool, run } = alone(buildCalendar);
    tool.result({ kind: 'calendar', day: THURSDAY, refused: false });
    run(620);
    expect(tool.mark.material.opacity).toBe(0);

    // The second meeting of the page: its row.
    tool.result({ kind: 'calendar', day: '', refused: true, event: 'review-2026-11-05' });
    expect(tool.mark.position.y).toBeCloseTo(0.086);
    // It flashes up in the first 210 ms, holds, and eases to half, where it stays.
    run(210);
    expect(tool.mark.material.opacity).toBeCloseTo(1);
    run(770);
    expect(tool.mark.material.opacity).toBeCloseTo(1);
    run(420);
    expect(tool.mark.material.opacity).toBeCloseTo(0.5);
    expect(run(20)).toBe(false);
    // The page stays turned to the day.
    expect(tool.flip.rotation.x).toBeCloseTo(TURNED);

    // The first meeting.
    tool.result({ kind: 'calendar', day: '', refused: true, event: 'standup-2026-11-05' });
    expect(tool.mark.position.y).toBeCloseTo(0.154);

    // A later meeting takes the second row, under the day's first.
    drawn.written = [];
    tool.result({ kind: 'calendar', day: '', refused: true, event: 'demo-2026-11-05' });
    expect(drawn.written).toEqual([
      'NOVEMBER',
      '5',
      'Thursday',
      '9:00 Standup',
      '16:30 Demo dry run',
    ]);
    expect(tool.mark.position.y).toBeCloseTo(0.086);

    // One the page does not show, or none named: the first row.
    tool.result({ kind: 'calendar', day: '', refused: true, event: 'retro-2026-11-06' });
    expect(tool.mark.position.y).toBeCloseTo(0.154);
    tool.result({ kind: 'calendar', day: '', refused: true, event: 'review-2026-11-05' });
    expect(tool.mark.position.y).toBeCloseTo(0.086);
    tool.result({ kind: 'calendar', day: '', refused: true });
    expect(tool.mark.position.y).toBeCloseTo(0.154);
  });

  test('the meeting that stays is the one `event` names, whatever `day` says', () => {
    const { tool, run } = alone(buildCalendar);
    tool.result({ kind: 'calendar', day: THURSDAY, refused: false });
    run(620);
    // The listing's text, or an id in it, is not read as the meeting.
    drawn.written = [];
    tool.result({ kind: 'calendar', day: 'review-2026-11-05', refused: true });
    expect(tool.mark.position.y).toBeCloseTo(0.154);
    tool.result({
      kind: 'calendar',
      day: '- 13:00-14:00 Design review [id: review-2026-11-05]',
      refused: true,
    });
    expect(tool.mark.position.y).toBeCloseTo(0.154);
    // Nor does a refusal's `day` change the day on the page.
    tool.result({
      kind: 'calendar',
      day: 'Friday 2026-11-06:\nNo events.',
      refused: true,
      event: 'review-2026-11-05',
    });
    expect(tool.mark.position.y).toBeCloseTo(0.086);
    expect(drawn.written).not.toContain('Friday');
    expect(drawn.written).toContain('13:00 Design review');
  });

  test('a title too long for its row is cut at a word, and ends with an ellipsis', () => {
    const { tool } = alone(buildCalendar);
    // The test's canvas measures 10 px a character, and a row holds 208 px: 19 characters and
    // the ellipsis. A title is cut back word by word until it fits, to its hour if need be.
    drawn.written = [];
    tool.result({
      kind: 'calendar',
      day: [
        'Thursday 2026-11-05:',
        '- 09:00-09:15 Quarterly planning and roadmap review (Room Kepler) [id: planning]',
        '- 13:00-14:00 Interdepartmentalcoordination [id: coordination]',
      ].join('\n'),
      refused: false,
    });
    expect(drawn.written.slice(-2)).toEqual(['9:00 Quarterly…', '13:00…']);
    // One that just fits is left whole.
    drawn.written = [];
    tool.result({
      kind: 'calendar',
      day: 'Friday 2026-11-06:\n- 10:00-11:00 Standup + demo [id: standup]',
      refused: false,
    });
    expect(drawn.written.at(-1)).toBe('10:00 Standup + demo');
    // A single word too long for its place, as a weekday beside the date has 204 px, is cut
    // letter by letter.
    drawn.written = [];
    tool.result({
      kind: 'calendar',
      day: 'Wednesdaywednesdaywednesday 2026-11-04:\nNo events.',
      refused: false,
    });
    expect(drawn.written).toContain('Wednesdaywednesdayw…');
  });

  test('settle mid-flash leaves the mark at its rest, on a page turned to its day', () => {
    const { tool, tweens, run } = alone(buildCalendar);
    tool.result({ kind: 'calendar', day: THURSDAY, refused: false });
    run(200);
    tool.result({ kind: 'calendar', day: '', refused: true, event: 'review-2026-11-05' });
    run(100);
    tweens.settle();
    expect(tool.flip.rotation.x).toBeCloseTo(TURNED);
    expect(tool.mark.material.opacity).toBeCloseTo(0.5);
    expect(run(20)).toBe(false);
  });

  test('the next listing clears the mark, and a mark with no day to show stays out of sight', () => {
    const { tool, run } = alone(buildCalendar);
    // Before any day was listed there is no page to mark: the front page covers the mark's place.
    drawn.written = [];
    tool.result({ kind: 'calendar', day: '', refused: true, event: 'standup-2026-11-05' });
    expect(drawn.written).toEqual([]);
    expect(tool.flip.rotation.x).toBe(0);

    tool.result({ kind: 'calendar', day: THURSDAY, refused: false });
    run(620);
    tool.result({ kind: 'calendar', day: '', refused: true, event: 'standup-2026-11-05' });
    run(1400);
    expect(tool.mark.material.opacity).toBeCloseTo(0.5);
    tool.result({ kind: 'calendar', day: 'Friday 2026-11-06:\nNo events.', refused: false });
    expect(tool.mark.material.opacity).toBe(0);
  });

  test('a result that is no day leaves the pages as they are', () => {
    const { tool, run, sparks } = alone(buildCalendar);
    drawn.written = [];
    tool.result({ kind: 'calendar', day: 'The calendar service did not answer.', refused: false });
    tool.result({ kind: 'sent' });
    expect(drawn.written).toEqual([]);
    expect(sparks).toEqual([]);
    expect(run(20)).toBe(false);
    expect(tool.flip.rotation.x).toBe(0);
  });

  test('with calm motion the page is turned at once, and the mark is on at once', () => {
    const { tool, run } = alone(buildCalendar, true);
    tool.result({ kind: 'calendar', day: THURSDAY, refused: false });
    expect(tool.flip.rotation.x).toBeCloseTo(TURNED);
    tool.result({ kind: 'calendar', day: '', refused: true, event: 'standup-2026-11-05' });
    expect(tool.mark.material.opacity).toBe(0.5);
    expect(run(20)).toBe(false);
  });

  test('as new it is on today’s page, with no mark', () => {
    const { tool, run } = alone(buildCalendar);
    tool.result({ kind: 'calendar', day: THURSDAY, refused: false });
    run(200);
    tool.result({ kind: 'calendar', day: '', refused: true, event: 'standup-2026-11-05' });
    run(200);
    drawn.written = [];
    tool.clear();
    expect(tool.flip.rotation.x).toBe(0);
    expect(tool.mark.material.opacity).toBe(0);
    expect(drawn.written).toEqual(['NOVEMBER', '9', 'Monday']);
    expect(run(20)).toBe(false);
  });
});
