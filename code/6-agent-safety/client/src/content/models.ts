// The menu's models as the screens say them, by their ids in GET /api/config's `models`
// (shellblocks/config.py): a model by its id, the seat it sits in, the ones in the seats, the
// role it is said to have and where it runs. The web app seats the picks
// (shellblocks/policy/menu.py); these only read the seats it sends.

import type { ConfigResponse, MenuModel, Seats, SessionView } from '../api/types';

// What a third brain is told before anything is sent, in the web app's own words for it (menu.py).
export const TWO_AT_MOST = 'Two at most: take one out to swap.';

// A model's role, which is one of the two seats: efficient, or capable.
export type Role = keyof Seats;

// A model's role in words. These two are Switchyard's own, and the only ones the page has for
// it: a model is never said to be open, frontier or local, on a card, a chip, a badge or in a
// line that turns a pick away.
export const ROLE_WORDS: Record<Role, string> = { efficient: 'Efficient', capable: 'Capable' };

// The heading over the builder's second section of models. The menu calls a model open or
// frontier (its `kind`, shellblocks/config.py), and the frontier ones stand in a section of
// their own, below the others, under these words. It is the one place where the page says the
// word, at the owner's wish (2026-11-18: "give gpt and claude its own section below the local
// models", which he calls the "frontier options"). A card, a chip, a badge and a line that
// turns a pick away still never say a model's kind.
export const FRONTIER_HEADING = 'Frontier options';

// The menu's models as the builder shows them, in two sections: the frontier models, and above
// them every other. Each keeps the menu's order. A menu with no frontier model, or with no
// other, has the one section it always had.
export type MenuSections = { models: MenuModel[]; frontier: MenuModel[] };

export function menuSections(models: MenuModel[]): MenuSections {
  const frontier = models.filter((each) => each.kind === 'frontier');
  const others = models.filter((each) => each.kind !== 'frontier');
  if (frontier.length === 0 || others.length === 0) return { models, frontier: [] };
  return { models: others, frontier };
}

// The menu's models in the order the builder shows them, from the top: the first of these that
// can go in is the one the ring points at (guide/nextStep.ts).
export function shownOrder(models: MenuModel[]): MenuModel[] {
  const sections = menuSections(models);
  return [...sections.models, ...sections.frontier];
}

// Where a model runs, in the page's two ways of saying it: on this machine, for the model the
// booth's own box serves, and remote for every other, whichever service runs it. By the model's
// home, and not by the web app's own name for it (`where`), so that no service is named to a
// visitor whatever the web app sends; the web app's words for the two are these same ones.
export function placeOf(model: Pick<MenuModel, 'home'>): string {
  return model.home === 'local' ? 'On this machine' : 'Remote';
}

// The role a model in the agent is said to have, on its card, its chip over the room and the
// badge of its replies; null for a model that is not in the agent. With two models, which
// Switchyard chooses between, it is the seat the web app gave it, whatever the menu calls the
// model: of two models of one tier, which the builder no longer puts in one agent and a
// session may still hold, one sits in the efficient seat. An agent's only model has
// no other to be told from, and nothing chooses it: it has no role, and its replies wear its
// name alone. The lab's agent has one model, so its badge never says a role.
export function roleOf(model: MenuModel, seats: Seats): Role | null {
  const seat = seatOf(model.id, seats);
  if (seat === null) return null;
  return seats.efficient !== null && seats.capable !== null ? seat : null;
}

// A model's line, for the copy of its card that flies to its chip with no face of its own: the
// role the menu gives it, and where it runs. "Efficient · On this machine", "Capable · Remote".
export function modelLine(model: MenuModel): string {
  return `${ROLE_WORDS[model.tier]} · ${placeOf(model)}`;
}

// The menu's model with this id: null for an empty seat, or for an id the menu does not list.
export function modelOf(id: string | null, config: ConfigResponse): MenuModel | null {
  if (id === null) return null;
  return config.models.find((model) => model.id === id) ?? null;
}

// The seat the model with this id sits in for this build, which is the tier the run gives it, not
// the menu's: in a session that holds both Nemotrons, Super VL sits in the capable seat, though
// the menu calls it efficient. Null for a model in neither seat.
export function seatOf(id: string, seats: Seats): keyof Seats | null {
  if (seats.efficient === id) return 'efficient';
  if (seats.capable === id) return 'capable';
  return null;
}

// The models in the seats, the efficient seat's first.
export function seatedModels(view: SessionView, config: ConfigResponse): MenuModel[] {
  const { efficient, capable } = view.selection.seats;
  return [efficient, capable].flatMap((id) => modelOf(id, config) ?? []);
}
