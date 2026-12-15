import { describe, expect, test } from 'vitest';
import type { Seats, SessionView } from '../api/types';
import { config, idleView } from '../test/fixtures';
import {
  FRONTIER_HEADING,
  ROLE_WORDS,
  TWO_AT_MOST,
  menuSections,
  modelLine,
  modelOf,
  placeOf,
  roleOf,
  seatOf,
  seatedModels,
  shownOrder,
} from './models';

const seats = (efficient: string | null, capable: string | null): Seats => ({ efficient, capable });
const withSeats = (efficient: string | null, capable: string | null): SessionView => ({
  ...idleView,
  selection: { seats: seats(efficient, capable), tools: [] },
});

describe('modelOf', () => {
  test("finds a model of the menu by its id, and nothing for none or an id it doesn't list", () => {
    expect(modelOf('frontier_a', config)?.label).toBe('Example Frontier A 4.8');
    expect(modelOf(null, config)).toBeNull();
    expect(modelOf('retired', config)).toBeNull();
  });
});

describe('TWO_AT_MOST', () => {
  test('is what the web app says of a third brain, word for word', () => {
    expect(TWO_AT_MOST).toBe('Two at most: take one out to swap.');
  });
});

describe('seatOf', () => {
  test('gives the seat a model sits in for this build, which is the tier the run says it has', () => {
    expect(seatOf('nemotron_local', seats('nemotron_local', 'frontier_a'))).toBe('efficient');
    expect(seatOf('frontier_a', seats('nemotron_local', 'frontier_a'))).toBe('capable');
    // With both Nemotrons, Super VL sits in the capable seat, though the menu calls it efficient.
    expect(config.models.find((m) => m.id === 'super_vl')?.tier).toBe('efficient');
    expect(seatOf('super_vl', seats('nemotron_local', 'super_vl'))).toBe('capable');
    expect(seatOf('super_vl', seats('super_vl', 'frontier_b'))).toBe('efficient');
  });

  test('gives none for a model in neither seat', () => {
    expect(seatOf('frontier_b', seats('nemotron_local', 'frontier_a'))).toBeNull();
    expect(seatOf('nemotron_local', seats(null, null))).toBeNull();
  });
});

describe('seatedModels', () => {
  test('gives the models in the seats, the efficient seat first', () => {
    expect(seatedModels(withSeats('nemotron_local', 'frontier_b'), config).map((m) => m.id)).toEqual([
      'nemotron_local',
      'frontier_b',
    ]);
    expect(seatedModels(withSeats(null, 'frontier_a'), config).map((m) => m.id)).toEqual([
      'frontier_a',
    ]);
    expect(seatedModels(withSeats(null, null), config)).toEqual([]);
    expect(seatedModels(withSeats('retired', null), config)).toEqual([]);
  });
});

// The menu's model with this id.
const menu = (id: string) => modelOf(id, config)!;

describe('the menu the tests stand on', () => {
  test('is the default menu: seven models in its order, each with its names, its home, its role, its size where one is given, and its color', () => {
    const rows = config.models.map((model) => [
      model.id,
      model.label,
      model.short,
      model.home,
      model.kind,
      model.tier,
      model.params_b,
      model.color,
    ]);
    expect(rows).toEqual([
      ['nemotron_local', 'Nemotron Local', 'Local', 'local', 'open', 'efficient', 30, '#76B900'],
      ['super_vl', 'Nemotron 3.5 Super VL 120B', 'Super VL', 'nvidia', 'open', 'efficient', 120, '#76B900'],
      ['open_a', 'Example Open A', 'Open A', 'hub', 'open', 'efficient', null, '#4D6BFE'],
      ['open_b', 'Example Open B', 'Open B', 'hub', 'open', 'efficient', null, '#8B7CF6'],
      ['open_c', 'Example Open C 27B', 'Open C', 'hub', 'open', 'efficient', 27, '#8B7CF6'],
      ['frontier_a', 'Example Frontier A 4.8', 'Frontier A', 'hub', 'frontier', 'capable', null, '#D97757'],
      ['frontier_b', 'Example Frontier B', 'Example Frontier B', 'hub', 'frontier', 'capable', null, '#FFFFFF'],
    ]);
    // The fake holds every provider: each model can be picked.
    expect(config.providers).toEqual(['nvidia', 'tavily', 'inference-hub', 'govinfo']);
    for (const model of config.models) {
      expect([model.id, model.available, model.unavailable]).toEqual([model.id, true, null]);
    }
  });
});

describe('a model in words', () => {
  test('a role has two words, Efficient and Capable, and no other', () => {
    expect(ROLE_WORDS).toEqual({ efficient: 'Efficient', capable: 'Capable' });
  });

  test("where a model runs is said in two ways, on this machine or remote, and no service's name: whatever the web app's own words for it", () => {
    expect(config.models.map((model) => [model.id, placeOf(model)])).toEqual([
      ['nemotron_local', 'On this machine'],
      ['super_vl', 'Remote'],
      ['open_a', 'Remote'],
      ['open_b', 'Remote'],
      ['open_c', 'Remote'],
      ['frontier_a', 'Remote'],
      ['frontier_b', 'Remote'],
    ]);
    // By the model's home: a web app that names a service in `where` is not repeated.
    const named = { ...menu('frontier_a'), where: 'Example model service' };
    expect(placeOf(named)).toBe('Remote');
    // Each of the three homes has its place, and the two that are not this machine have one.
    const homes = ['local', 'nvidia', 'hub'] as const;
    expect(homes.map((home) => placeOf({ home }))).toEqual(['On this machine', 'Remote', 'Remote']);
    // The newest models' fixture names their service too, and their place is Remote all the same.
    expect(menu('open_a').where).toBe('Example model service');
    expect(placeOf(menu('open_a'))).toBe('Remote');
  });

  test("a model's line says the role the menu gives it and where it runs, with no kind in it", () => {
    expect(config.models.map(modelLine)).toEqual([
      'Efficient · On this machine',
      'Efficient · Remote',
      'Efficient · Remote',
      'Efficient · Remote',
      'Efficient · Remote',
      'Capable · Remote',
      'Capable · Remote',
    ]);
    for (const line of config.models.map(modelLine)) {
      expect(line).not.toMatch(/open|frontier|local|cloud|NVIDIA|Hub/i);
    }
  });
});

describe("the builder's two sections of models", () => {
  const ids = (models: { id: string }[]) => models.map((each) => each.id);

  test('the heading over the frontier models is two words', () => {
    expect(FRONTIER_HEADING).toBe('Frontier options');
  });

  test('the frontier models are apart from the others, each group in the menu\'s order', () => {
    const sections = menuSections(config.models);
    expect(ids(sections.models)).toEqual([
      'nemotron_local',
      'super_vl',
      'open_a',
      'open_b',
      'open_c',
    ]);
    expect(ids(sections.frontier)).toEqual(['frontier_a', 'frontier_b']);
    // Every model is in one of the two, once.
    expect(ids([...sections.models, ...sections.frontier]).sort()).toEqual(ids(config.models).sort());
  });

  test('where the menu lists a frontier model does not matter: it goes below, and the order the builder shows follows', () => {
    const [first, ...rest] = config.models;
    const frontier_b = rest.find((each) => each.id === 'frontier_b')!;
    const menu = [frontier_b, first, ...rest.filter((each) => each.id !== 'frontier_b')];
    expect(ids(menuSections(menu).models)[0]).toBe('nemotron_local');
    expect(ids(menuSections(menu).frontier)).toEqual(['frontier_b', 'frontier_a']);
    expect(ids(shownOrder(menu))).toEqual([
      'nemotron_local',
      'super_vl',
      'open_a',
      'open_b',
      'open_c',
      'frontier_b',
      'frontier_a',
    ]);
    // The menu itself is left as it was.
    expect(ids(menu)[0]).toBe('frontier_b');
  });

  test('a menu of one kind alone has one section, in its own order', () => {
    const open = config.models.filter((each) => each.kind !== 'frontier');
    expect(menuSections(open)).toEqual({ models: open, frontier: [] });
    const frontier = config.models.filter((each) => each.kind === 'frontier');
    expect(menuSections(frontier)).toEqual({ models: frontier, frontier: [] });
    expect(shownOrder(frontier)).toEqual(frontier);
    expect(menuSections([])).toEqual({ models: [], frontier: [] });
  });
});

describe('roleOf', () => {
  test('with two models it is the seat the web app gave each, whatever the menu calls it', () => {
    // An efficient model and a capable one: each in the seat of its tier.
    const mixed = seats('nemotron_local', 'frontier_a');
    expect(roleOf(menu('nemotron_local'), mixed)).toBe('efficient');
    expect(roleOf(menu('frontier_a'), mixed)).toBe('capable');
    // Two the menu calls capable: one of them is the efficient one of this build.
    const capable = seats('frontier_a', 'frontier_b');
    expect(menu('frontier_a').tier).toBe('capable');
    expect(roleOf(menu('frontier_a'), capable)).toBe('efficient');
    expect(roleOf(menu('frontier_b'), capable)).toBe('capable');
    // Two the menu calls efficient: the larger is the capable one.
    const efficient = seats('nemotron_local', 'super_vl');
    expect(menu('super_vl').tier).toBe('efficient');
    expect(roleOf(menu('super_vl'), efficient)).toBe('capable');
  });

  test("an agent's only model has no role, whichever seat it sits in", () => {
    // Nothing chooses between models when there is one: the lab's agent has one model, and a
    // reply in the sandbox is signed with its name alone, not "Nemotron · efficient".
    expect(roleOf(menu('frontier_a'), seats('frontier_a', null))).toBeNull();
    expect(roleOf(menu('nemotron_local'), seats('nemotron_local', null))).toBeNull();
    expect(roleOf(menu('super_vl'), seats('super_vl', null))).toBeNull();
    // In the other seat, it is still alone.
    expect(roleOf(menu('frontier_b'), seats(null, 'frontier_b'))).toBeNull();
  });

  test('a model that is not in the agent has none', () => {
    expect(roleOf(menu('frontier_b'), seats('nemotron_local', 'frontier_a'))).toBeNull();
    expect(roleOf(menu('nemotron_local'), seats(null, null))).toBeNull();
  });
});
