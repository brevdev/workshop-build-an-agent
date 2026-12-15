// The booth room's words: the DOM over its canvas. The robot's bubble over its head; the label
// of the thing the pointer is on; the rule pills by the door's plates; the tags of the requests
// at the door; the host tag; each model's badge by its home; the caption of
// the beat a piece plays; Reset view; and the approval card at the door. Each stands where
// placeTags puts it, so that none covers another, in the free band the stage's panels leave of
// the room (freeBand). What they say is the session's (content/roomLabels.ts).
//
// A thing in the room, and each plate on its door, has a place of its own for the focus
// (BoothPlaces.tsx), so that a keyboard reaches what a pointer finds in the scene: with the focus
// on it, its label shows, or its pill, as with the pointer on it. A piece's thing is a button
// there, which opens the piece's explainer (onSelectPiece). None of the words takes the pointer
// (BoothWords.css): a press goes through to the canvas, where the room's host picks the scene and
// hands what it found to selectFromPick (content/roomLabels.ts).
import { type CSSProperties, type ReactNode, type Ref, useState } from 'react';
import type { ConfigResponse, PieceName, SessionView } from '../../api/types';
import { seatedModels } from '../../content/models';
import { pieceName } from '../../content/pieces';
import { DROP_BOX_WORDS } from '../../content/room';
import {
  badgeLine,
  type Caption,
  captionOf,
  makerOf,
  pieceOf,
  plateOf,
  plateWords,
  requestWords,
  ROOM_NAMES,
  type RoomLabel,
  roomLabel,
  sentWords,
  wearsATag,
} from '../../content/roomLabels';
import type { Anchor, Anchors, Picked } from '../../scene';
import { KEY_TYPING, REACH_MS } from '../../scene/booth/reach';
import type { Beat, BoothRoomState, Insets, RoomObjectId, ToolId } from '../../scene/commands';
import { useChipsCorner } from '../../state/chipsCorner';
import { Place, ResetView } from './BoothPlaces';
import { type Box, cardSide, hangCard, type Hung, placeCard } from './placeCard';
import {
  type Edges,
  freeBand,
  placeTags,
  type RequestSide,
  type Size,
  stepsAside,
  type TagInput,
} from './placeTags';
import { budget, type Routine, sameCount } from './routine';
import { Tag } from './Tag';
import { useDoorNews } from './useDoorNews';
import { usePick } from './usePick';
import { useRefusal } from './useRefusal';
import { useSizes } from './useSizes';
import { useWhiles } from './useWhiles';
import './Room3D.css';
import './BoothWords.css';

export type BoothWordsProps = {
  ref?: Ref<HTMLDivElement>;
  // The room's name, for a screen reader.
  label: string;
  // The room at rest, as the director has it from the session: which tools, homes and pieces
  // stand in it, whether Switchyard does, and the door's plates with whose each is.
  state: BoothRoomState;
  // The session: what each label says at this stage, the feed's requests at the door, the model
  // each step goes to, and the piece that is applying.
  view: SessionView;
  // The menu, for the models' names and where each runs.
  config: ConfigResponse;
  // Where the scene's things stand, as the world last reported it; null before its first frame.
  // A request on its way wears a tag when its anchor carries the id its capsule command gave it:
  // that of a line of the feed that wears one (wearsATag), or, for the agent with no shell,
  // which has no feed, that of the tool call whose request it is.
  anchors: Anchors | null;
  // What the pointer is over in the scene, as the world picks it.
  pointed: Picked;
  // The room's box, in CSS px, and how much of it the stage's panels cover from each edge: the
  // words keep to the band between them. None covers nothing.
  room: Box;
  insets?: Insets;
  // The robot's line (useBoothBubble), or null while it says nothing.
  bubble: string | null;
  // The beat a piece is playing, as the world's onBeat last said, or null once its beats are over.
  beat?: Beat | null;
  // The host tag: the name of a host a request reached, and the point of the scene it rides
  // over. The other branch's rode over its globe, "the internet", which this room does not have:
  // none shows unless the room's host has a point to give it.
  hostTag?: { text: string; at: Anchor } | null;
  // The piece whose explainer is open, and the way to open one: a piece's thing asks for it.
  selectedPiece?: PieceName | null;
  onSelectPiece?: (piece: PieceName) => void;
  // The approval card's slot, which comes out at the door (placeCard): the stage's own element,
  // as it is. While it renders nothing there is no card: only what the browser lays out counts.
  card?: ReactNode;
  // The take-home's still room: one frame, no hands.
  still?: boolean;
  calm?: boolean;
  // Whether the visitor has turned, zoomed or shifted the room from the view's own look, and the
  // way back, which the room then offers.
  viewMoved?: boolean;
  onResetView?: () => void;
  // The canvas, and what covers it while the scene loads.
  children: ReactNode;
};

// A thing in the room that has a label: one of its objects, or a tool on its floor.
type Thing = RoomObjectId | ToolId;

const TOOLS: ReadonlySet<string> = new Set<ToolId>([
  'weather',
  'govinfo',
  'web_search',
  'wikipedia',
  'open_library',
  'the_met',
  'yahoo_finance',
  'chart',
  'calendar',
  'codelab',
  'easel',
  'email',
]);

// Each tag's size before the browser has laid it out, and in jsdom, which lays nothing out: the
// other branch's own stand-ins, and Reset view's as Room3D.css draws it.
const NOMINAL = {
  bubble: { w: 300, h: 60 },
  label: { w: 300, h: 40 },
  refusal: { w: 300, h: 60 },
  pill: { w: 220, h: 26 },
  host: { w: 190, h: 32 },
  request: { w: 220, h: 30 },
  // The tag of a request whose card is out: its stamp alone, "Waiting".
  waiting: { w: 96, h: 32 },
  badge: { w: 230, h: 40 },
  beat: { w: 460, h: 124 },
  // A key's bar under the caption's line, with the air over it.
  keyBar: { w: 380, h: 36 },
  resetView: { w: 112, h: 32 },
} satisfies Record<string, Size>;

// How wide the caption of keys going into the safe is, where the band lets it: wider than any
// other, as the one thing to read while it stands in the middle of the room.
const KEYS_WIDE = 520;

// How wide the free band was on the other branch's stage, 1600 × 900, where the sizes below were
// read off its room: here the room is drawn as much larger, or smaller, as the band is.
const MOCKUP_BAND = 808;

// How large the scene draws what the words keep off, on the other branch's stage, in px: the
// robot under the top of its head, the desk's monitor, the records cabinet, the Spark, the
// safe, the cloud and the Gateway's sign under their points. The scene
// gives a point for each, not its outline, so these stand in for it.
const DRAWN = {
  robot: { w: 90, h: 145 },
  monitor: { w: 56, h: 44 },
  records: { w: 64, h: 100 },
  spark: { w: 96, h: 90 },
  safe: { w: 90, h: 116 },
  cloud: { w: 100, h: 56 },
  sign: { w: 96, h: 26 },
} satisfies Record<string, Size>;

// The robot's head, the top of what the scene draws of it (DRAWN.robot), and a request on its
// way, round its point, on the other branch's stage: what the approval card leaves in sight.
const HEAD: Size = { w: 90, h: 64 };
const REQUEST: Size = { w: 36, h: 36 };

// How wide the desk's refusal may be, as a share of the band: between the records cabinet and
// the door, where its words stand while the robot is at the desk, there is less than a label's
// 300 px on a stage under 1600 px wide. At 1600 × 900 this is over 300, and changes nothing.
const DESK_WORDS = 0.4;

// How far in from the band's corner Reset view stands, and how much air the tags and the card
// leave round it.
const CORNER = 12;
const RESET_AIR = 6;

// How much air a model's badge leaves round the agent's chips in the band's other corner.
const CHIPS_AIR = 6;

// How far into the gutter beside a panel the approval card may stand. The stage's insets hold
// 24 px of gutter between each panel and what the room draws (components/stage/stageInsets.ts,
// GUTTER): the card, which is no part of the room's picture, may take all of it but 8 px, where
// the band alone is too narrow for it to stand clear of the door.
export const CARD_INTO_GUTTER = 16;

// How tall the door's card stands with the one note that comes to it, in px at the card's own
// 360: some seconds after it is out the agent tries again by another program, and the card says
// so in three lines more (ApprovalCard: 226 px, then 302). The box the card hangs in by its
// foot is that tall from the start, so that the note has its room over the card's buttons,
// which stay where the visitor's hand is (placeCard.ts, hangCard).
const CARD_NOTED = 304;

// How near the room's foot the approval card may hang in a band lower than CARD_NOTED, as a
// narrow stage's band across its top is (components/stage/stageInsets.ts): there the card comes
// down over the hint's place, to 8 px over the room's foot, where the panels start under it, and
// the stage puts the hint away while it is out (StageLayout.css).
const CARD_LOW_FOOT = 8;

const classes = (...names: (string | false | null | undefined)[]) =>
  names.filter(Boolean).join(' ');

const inSight = (at: Anchor | undefined | null): at is Anchor =>
  at !== undefined && at !== null && at.visible;

const middle = (box: Edges) => (box.l + box.r) / 2;

export function BoothWords({
  ref,
  label,
  state,
  view,
  config,
  anchors,
  pointed,
  room,
  insets,
  bubble: line,
  beat = null,
  hostTag = null,
  selectedPiece = null,
  onSelectPiece,
  card,
  still = false,
  calm = false,
  viewMoved = false,
  onResetView,
  children,
}: BoothWordsProps) {
  const band = freeBand(room, insets);
  const bandWidth = band.r - band.l;
  const [sizes, onSize] = useSizes();
  const chips = useChipsCorner();
  const sized = (id: string, nominal: Size) => sizes[id] ?? nominal;
  const whiles = useWhiles(view.id);
  // Each step lights its model's badge for a moment: all that names the model it went to.
  usePick(view, whiles.show);
  // The door comes with the sandbox; the models' lanes, and their badges, with the inference
  // policy.
  const doorStands = state.pieces.includes('sandbox');
  const lanesDrawn = state.pieces.includes('inference');
  const plates = state.plates.map((plate) => ({
    key: `${plate.host}:${plate.port}`,
    mine: plate.mine,
  }));
  // A request is on its way to the door for as long as the scene flies it: no time at all with
  // calm motion, or in the take-home's still.
  useDoorNews(view, plates, anchors, whiles.show, calm || still ? 0 : REACH_MS);
  const head = headOf(anchors);
  // What the shell just refused the agent, pinned at the thing it was refused at: the records,
  // the desk, or the guard, whose words come as the message it stopped reaches the door. The
  // take-home's still pins none.
  const refused = useRefusal(view, calm ? 0 : REACH_MS);
  const refusal = still ? null : refused;
  const refusedAt = refusal === null ? undefined : anchorOf(refusal.thing, anchors);
  // Where those words stand, which they keep for their time (placeTags): the robot walks on
  // under them. The next refusal's are placed anew.
  const [wordsStood, setWordsStood] = useState<{ of: object; x: number; y: number } | null>(null);

  // The things that stand in the room and say something, each where the scene has it; and the
  // door's plates in sight, once the door stands.
  const things = thingsOf(state).flatMap((id) => {
    const said = labelOf(id, state, view, config);
    const at = anchorOf(id, anchors);
    return said === null || !inSight(at) ? [] : [{ id, said, at }];
  });
  const onDoor = doorStands
    ? plates.flatMap((plate) => {
        const at = anchors?.plates[plate.key];
        return inSight(at) ? [{ ...plate, at }] : [];
      })
    : [];

  // The thing whose label shows: the one the pointer is on in the scene, else the one with the
  // focus. And the plate whose pill shows with it: the pointed one, or the one with the focus.
  // A place that goes from the page, as its thing goes out of sight, has the focus no longer,
  // and no blur says so: its focus is forgotten here, so that nothing shows for it once it is
  // back.
  const [focused, setFocused] = useState<Thing | null>(null);
  const [focusedPlate, setFocusedPlate] = useState<string | null>(null);
  if (focused !== null && !things.some((thing) => thing.id === focused)) setFocused(null);
  if (focusedPlate !== null && !onDoor.some((plate) => plate.key === focusedPlate)) {
    setFocusedPlate(null);
  }
  const hovered = pointed?.kind === 'object' || pointed?.kind === 'tool' ? pointed.id : null;
  const named = hovered ?? focused;
  // The point a thing's label stands at: its own. But the Gateway stands by the band's edge,
  // with the guard and the door at its left: its label has no room over its sign, and beside
  // it would lie on the guard. So its label stands over it as far in as the band lets it, and
  // no lower than the guard's own, over the guard's head.
  const labelPoint = (id: Thing): Anchor | undefined => {
    const at = anchorOf(id, anchors);
    if (id !== 'gateway' || !inSight(at)) return at;
    const guard = anchorOf('guard', anchors);
    const reach = band.r - sized('label', NOMINAL.label).w / 2;
    return {
      ...at,
      x: Math.min(at.x, Math.max(reach, band.l)),
      y: inSight(guard) ? Math.min(at.y, guard.y) : at.y,
    };
  };
  const said = named === null ? null : labelOf(named, state, view, config);
  const saidAt = named === null ? undefined : labelPoint(named);
  const pointedPlate = pointed?.kind === 'plate' ? `${pointed.host}:${pointed.port}` : null;

  // Reset view, in the band's corner while the look is away from the view's own: where it
  // stands, with a little air round it, for the card and the tags to keep off.
  const resets = viewMoved && onResetView !== undefined && !still;
  const resetSize = sized('reset', NOMINAL.resetView);
  const resetBox: Edges | null = resets
    ? {
        l: band.r - CORNER - resetSize.w - RESET_AIR,
        r: band.r - CORNER + RESET_AIR,
        t: band.b - CORNER - resetSize.h - RESET_AIR,
        b: band.b - CORNER + RESET_AIR,
      }
    : null;

  // The requests on their way that wear a tag: those in sight whose anchor carries the id of a
  // line of the feed that wears one, each with that line's words, or the id of a call of the
  // agent with no shell, with the tool and where its request goes. Never by their order: the
  // room holds its requests in an order of its own, and some of them stand for nothing.
  const flying = (anchors?.capsules ?? []).filter((capsule) => capsule.visible);
  const worn = flying.some((capsule) => capsule.id !== undefined);
  const doorLines = worn
    ? new Map(view.feed.filter(wearsATag).map((item) => [item.id, item]))
    : null;
  const sent = worn
    ? new Map(
        view.transcripts.twin
          .filter((message) => message.role === 'tool' && !message.replay)
          .map((message) => [message.id, message]),
      )
    : null;
  const tagged = new Set<string>();
  const wearing = flying.flatMap((capsule) => {
    const { id } = capsule;
    if (id === undefined || tagged.has(id)) return [];
    const item = doorLines?.get(id);
    const call = sent?.get(id);
    const words =
      item !== undefined
        ? requestWords(item, view)
        : call !== undefined
          ? sentWords(call, config)
          : null;
    if (words === null) return [];
    tagged.add(id);
    return [{ id, at: capsule, words }];
  });

  // The routine words, which keep to a budget of one (routine.ts): the caption of the beat a
  // piece plays, the robot's bubble, each rule's pill in its time, and the tag of each request
  // on its way, which the door has not stamped yet. The caption comes first, then the bubble,
  // then the newest pill or tag. What the door did is no routine word, and shows whatever else
  // does: a request's tag from the moment it wears its stamp, Allowed as much as Denied or
  // Waiting. A host is named once: while a request the door allowed wears its tag, its rule's
  // pill stays in. The pill of the plate the visitor points at, or has the focus on, is
  // theirs, and no routine word: it shows whatever else does.
  const [count, setCount] = useState<Routine[]>([]);
  const wanted = captionOf(beat, view);
  const captionName = wanted === null ? null : nameOf(wanted);
  const bubbleName = line !== null && inSight(head) ? `bubble:${line}` : null;
  // While the agent sleeps, with the sandbox alone round it, the robot's bubble says nothing
  // (hooks/useBoothBubble.ts). Its line held the routine words' one place whenever a request
  // of that agent was on its way, so that request wore no tag until the door had stamped it:
  // it wears none now either, and its stamp shows as it did.
  const asleep = state.pieces.includes('sandbox') && !state.pieces.includes('inference');
  const riding = ({ at, words }: (typeof wearing)[number]) =>
    words.stamp === null || at.arrived === false;
  const onItsWay = asleep ? [] : wearing.filter(riding);
  const allowed = wearing.filter(({ words }) => words.stamp === 'Allowed');
  const hosts = new Set(allowed.map(({ words }) => words.text));
  const asked = (key: string) => key === pointedPlate || key === focusedPlate;
  const news = onDoor.filter(
    ({ key }) => !asked(key) && whiles.on(`pill:${key}`) && !hosts.has(key),
  );
  const counted = budget(count, [
    ...(captionName === null ? [] : [captionName]),
    ...(bubbleName === null ? [] : [bubbleName]),
    ...news.map(({ key }) => `pill:${key}`),
    ...onItsWay.map(({ id }) => `request:${id}`),
  ]);
  if (!sameCount(count, counted)) setCount(counted);
  const retired = new Set(counted.filter((each) => each.out).map((each) => each.name));
  // The caption and the robot's line that show: each unless it was retired.
  const caption = captionName !== null && retired.has(captionName) ? null : wanted;
  const bubble = bubbleName !== null && retired.has(bubbleName) ? null : line;

  // The rule pills that show: the pointed plate's, the focused one's, and those whose time it
  // is, within the budget. And the requests' tags that show: all but the routine ones retired.
  const inTime = new Set(news.map(({ key }) => key));
  const pills = onDoor.filter(
    ({ key }) => asked(key) || (inTime.has(key) && !retired.has(`pill:${key}`)),
  );
  const requests = wearing.filter(
    (request) => !retired.has(`request:${request.id}`) && !(asleep && riding(request)),
  );

  // The models' badges, once the inference policy is in. The take-home's still wears no badge:
  // the lines under it name the models, and in a room that small a badge would cover much of
  // it. Switchyard has no tag of its own: its switch moves, and the badge of the model it
  // picked lights by that model's home, which says the pick with less to read.
  const badges =
    lanesDrawn && !still
      ? seatedModels(view, config).map((model) => ({
          model,
          home: model.home === 'local' ? ('spark' as const) : ('cloud' as const),
          live: whiles.on(`live:${model.id}`),
        }))
      : [];
  // Each request's tag keeps the side of its request it stands at, for as long as the
  // request is in sight: what it would cover changes with every frame of the request's flight.
  //
  // It keeps it under a name (sideName): the tag's own, by the words it wears, and, once it
  // wears its stamp alone, how tall the box is that the card hangs in. So a tag is placed
  // anew as it turns to its stamp, where the side it came to the door with says nothing of
  // a tag a third as wide; and again as the card outgrows its box, when a second request's
  // card comes: that is no passing thing to keep a side through, and a tag that kept its
  // side then could stay under the taller card with a free side beside it.
  const [tagSides, setTagSides] = useState<Record<string, RequestSide>>({});
  const [hung, setHung] = useState<Hung | null>(null);
  const sideName = (id: string, only: boolean) =>
    only ? `${tagName(id, only)}:${hung?.h ?? 0}` : tagName(id, only);

  // The caption's size goes by a name of its own for each count of bars, as its bars make it
  // taller: the size the caption before it had says nothing of it, and until the browser has
  // laid it out it is placed as so many bars taller than a caption with none. One with bars
  // is wider, and stands in the middle of the band (placeTags).
  const bars = wanted?.keys.length ?? 0;
  const beatName = bars === 0 ? 'beat' : `beat:${bars}`;
  const beatFull = bars === 0 ? NOMINAL.beat.w : KEYS_WIDE;
  const beatSize = {
    w: Math.max(0, Math.min(beatFull, bandWidth - 20)),
    h: sized(beatName, { w: beatFull, h: NOMINAL.beat.h + bars * NOMINAL.keyBar.h }).h,
    middle: bars > 0,
  };

  // What the scene draws, each a box round its point, as large as the room is drawn here.
  const scale = Math.max(0.5, Math.min(2, bandWidth / MOCKUP_BAND));
  const drawn = (at: Anchor | undefined, { w, h }: Size, round = false): Edges | null => {
    if (!inSight(at)) return null;
    const top = round ? at.y - (h * scale) / 2 : at.y;
    return {
      l: at.x - (w * scale) / 2,
      r: at.x + (w * scale) / 2,
      t: top,
      b: top + h * scale,
    };
  };
  const objects = anchors?.objects ?? {};
  // The desk's words are no wider than the room between the cabinet and the door lets them be;
  // and the records cabinet, where it is in sight, is what they keep off there.
  const deskWords = Math.min(NOMINAL.refusal.w, Math.floor(bandWidth * DESK_WORDS));
  const records = drawn(objects.records, DRAWN.records);
  const cabinet = records === null ? [] : [records];

  // The agent's chips over the band's top right corner, as the builder says the browser laid
  // them out in that band (chipsCorner.ts), with a little air round them: a model's badge
  // over the cloud keeps off them. The take-home's still room has no builder over it.
  const cornerBox: Edges | null =
    chips === null || still
      ? null
      : {
          l: band.l + chips.l - CHIPS_AIR,
          t: band.t + chips.t - CHIPS_AIR,
          r: band.l + chips.r + CHIPS_AIR,
          b: band.t + chips.b + CHIPS_AIR,
        };

  const tags: Omit<TagInput, 'card'> = {
    band,
    robot: drawn(head, DRAWN.robot),
    monitor: drawn(objects.desk, DRAWN.monitor),
    spark: state.homes.spark ? drawn(objects.spark, DRAWN.spark) : null,
    safe: drawn(objects.safe, DRAWN.safe),
    cloud: state.homes.cloud ? drawn(objects.cloud, DRAWN.cloud) : null,
    sign: drawn(objects.gateway, DRAWN.sign),
    door: anchors?.outlines?.door ?? null,
    resetView: resetBox,
    corner: cornerBox,
    pills: pills.map(({ key, at }) => ({ key, at, size: sized(`pill:${key}`, NOMINAL.pill) })),
    bubble:
      bubble !== null && inSight(head) ? { at: head, size: sized('bubble', NOMINAL.bubble) } : null,
    label:
      said !== null && inSight(saidAt) ? { at: saidAt, size: sized('label', NOMINAL.label) } : null,
    refusal:
      refusal !== null && inSight(refusedAt)
        ? {
            at: refusedAt,
            size: sized('refusal', NOMINAL.refusal),
            stood: wordsStood?.of === refusal ? wordsStood : null,
            // The desk's words, with no free place at the desk, stand under it on the robot's
            // body rather than on the records cabinet, the other thing a refusal is pinned
            // at: off the robot's head, which shows that it was stopped.
            onBody: refusal.thing === 'desk' ? { head: drawn(head, HEAD), off: cabinet } : null,
          }
        : null,
    host:
      hostTag !== null && hostTag.at.visible
        ? { at: hostTag.at, size: sized('host', NOMINAL.host) }
        : null,
    requests: requests.map(({ id, at, words }) => ({
      at,
      // By the size of the words it wears now (tagName): a tag that has just turned to its
      // stamp alone is placed by a stamp's size, not by the width it had with its host, until
      // the browser has laid it out anew.
      size: sized(
        tagName(id, alone(at, words)),
        alone(at, words) ? NOMINAL.waiting : NOMINAL.request,
      ),
      box: drawn(at, REQUEST, true),
      side: tagSides[sideName(id, alone(at, words))] ?? null,
      waits: alone(at, words),
    })),
    badges: badges.map(({ model, home }) => ({
      id: model.id,
      home,
      size: sized(`badge:${model.id}`, NOMINAL.badge),
    })),
    beat: caption === null ? null : beatSize,
  };

  // The approval card, at the door: in the band, and the gutters beside the panels where it
  // needs them; in a band lower than the card, down over the hint's place too (CARD_LOW_FOOT).
  // Its slot is on the page whenever the stage hands one; there is a card only
  // while the browser lays one out in it, which its size says: an empty slot has none, is in
  // nothing's way, and has nothing placed for it.
  //
  // The card hangs by its foot in a box as tall as it may grow (hangCard). The box is chosen as
  // the card comes out (placeCard), where it covers nothing of the door's moment: first of all
  // the door with its lamp and the guard, as the scene outlines them, each request that waits
  // there, and Reset view in its corner; then the tags of those requests; then what passes,
  // the robot's head and its bubble. The tags and the bubble are taken where they stand with
  // no card in the room, so that the card comes out beside them; and a request still on its
  // way to wait is taken where it will stand (the scene's doorWait), with its tag as it will
  // be there, its stamp alone. A tag's place counts as taken or not, since its tag steps aside
  // for the card: by a row of it or by all of it (placeCard, Kept). After that the box is kept
  // for as long as the door stands where it did, whatever comes to stand under it: a view that
  // turns, or a window that changes, takes the door elsewhere, and the card goes with it. A
  // card that has gone leaves none.
  const slot = card !== undefined && card !== null && card !== false;
  const cardSize: Size | undefined = slot ? sizes.card : undefined;
  const into = (inset: number | undefined) => Math.min(CARD_INTO_GUTTER, inset ?? 0);
  const low = band.b - band.t < CARD_NOTED;
  const cardBand = {
    l: band.l - into(insets?.left),
    r: band.r + into(insets?.right),
    t: band.t,
    b: low ? Math.max(band.b, room.h - CARD_LOW_FOOT) : band.b,
  };
  const outlines = anchors?.outlines ?? {};
  const doorAt = doorOf(anchors);
  const doorWait = anchors?.doorWait;
  const hangs =
    cardSize === undefined
      ? null
      : hangCard({
          was: hung,
          by: [
            ...Object.values(cardBand),
            ...Object.values(outlines.door ?? { x: doorAt?.x, y: doorAt?.y }),
            resetBox === null ? 0 : 1,
          ]
            .map((px) => Math.round(px ?? 0))
            .join(' '),
          card: cardSize,
          least: CARD_NOTED,
          top: cardBand.t,
          height: cardBand.b - cardBand.t,
          choose: (box, tall) => {
            // The requests whose card is out, each where it waits, or will: at the door. One
            // on its way whose tag is out, the robot's bubble having the room's one routine
            // place, is among them (`toCome`): its stamp will stand there as it arrives.
            const whereItWaits = ({ at, words }: (typeof wearing)[number]) =>
              words.tone !== 'wt' ? null : at.arrived === false && inSight(doorWait) ? doorWait : at;
            const waiting = requests.map(whereItWaits);
            const toCome = wearing
              .filter((each) => !requests.includes(each))
              .flatMap((each) => whereItWaits(each) ?? []);
            const stamp = (at: Anchor) => ({
              at,
              box: drawn(at, REQUEST, true),
              size: NOMINAL.waiting,
              waits: true,
            });
            const bare = placeTags({
              ...tags,
              card: null,
              requests: [
                ...tags.requests.map((request, i) => {
                  const at = waiting[i];
                  return at === null ? request : { ...request, ...stamp(at) };
                }),
                ...toCome.map((at) => ({ ...stamp(at), side: null })),
              ],
            });
            const places = [...waiting, ...toCome];
            const waits = places.map((at) => at !== null);
            return placeCardIn(cardBand, {
              door: doorAt,
              doorBox: outlines.door ?? null,
              keep: [
                [
                  outlines.guard ?? null,
                  resetBox,
                  ...places.map((at) => (at === null ? null : drawn(at, REQUEST, true))),
                ],
                // Each tag's place, which is taken or not: its tag steps aside for the card.
                bare.requests
                  .filter((_, i) => waits[i])
                  .map((place) => ({ ...place, steps: stepsAside(NOMINAL.waiting) })),
                [drawn(head, HEAD), bare.bubble],
              ],
              card: box,
              hangs: tall,
            });
          },
        });
  if (hung !== hangs && !sameBox(hung, hangs)) setHung(hangs);
  const cardBox: Edges | null =
    hangs === null || cardSize === undefined
      ? null
      : { l: hangs.x, t: hangs.foot - cardSize.h, r: hangs.x + cardSize.w, b: hangs.foot };

  const placed = placeTags({ ...tags, card: cardBox });
  // The caption is as wide as its place: narrower than itself beside the safe, where the band
  // has not left its width there (placeTags), and its words are set closer then
  // (BoothWords.css, tight). So are those of a caption of keys in a band too narrow for its
  // full width.
  const beatWidth = placed.beat === null ? beatSize.w : placed.beat.r - placed.beat.l;
  const beatTight = beatWidth < (bars === 0 ? beatSize.w : KEYS_WIDE);
  // Each request's tag keeps the side it stands at now, under its name; a request that has
  // gone is forgotten, and so is the side a tag had under another name.
  const standing = requests.map(
    ({ id, at, words }, i) => [sideName(id, alone(at, words)), placed.requests[i].side] as const,
  );
  if (
    standing.length !== Object.keys(tagSides).length ||
    standing.some(([name, at]) => tagSides[name] !== at)
  ) {
    setTagSides(Object.fromEntries(standing));
  }

  // And a refusal's words where they stand now, by the middle of their foot's line: kept
  // from when the browser has laid them out, whose size is the one they are placed by.
  const wordsAt =
    refusal === null || placed.refusal === null || sizes.refusal === undefined
      ? null
      : { of: refusal, x: middle(placed.refusal), y: placed.refusal.b + 8 };
  if (
    wordsAt?.of !== wordsStood?.of ||
    wordsAt?.x !== wordsStood?.x ||
    wordsAt?.y !== wordsStood?.y
  ) {
    setWordsStood(wordsAt);
  }

  return (
    // A resting place for the focus (a11y/layers.ts, focusLost): Reset view leaves the focus
    // here as it goes, rather than nowhere.
    <div
      ref={ref}
      className={classes('room3d', 'booth-words', still && 'still', calm && 'calm')}
      role="group"
      aria-label={label}
      tabIndex={-1}
      data-focus-rest=""
    >
      {children}
      {/* The approval card first: the decision is the first thing the keyboard and a screen
          reader come to, as in the flat room. It is placed by its own numbers, so its place on
          the page is the same wherever it stands here. */}
      {slot && (
        <Tag
          id="card"
          onSize={onSize}
          // A slot that goes takes its card's size with it: one that comes back starts empty.
          forget
          className="room3d-card"
          // By its foot: the browser lays a card that grows out upward from there, at once.
          // An empty slot, which draws nothing, waits in the band's corner for its card; and
          // so does a card for the one frame the browser needs to say how large it is: it is
          // not shown there, and shows once its box is chosen, with no fade. Where nothing
          // says a size, as in jsdom, nothing is waited for.
          style={{
            left: hangs?.x ?? cardBand.l,
            bottom: room.h - (hangs?.foot ?? cardBand.b),
            maxWidth: cardBand.r - cardBand.l,
            maxHeight: cardBand.b - cardBand.t,
            visibility: hangs === null && laidOut() ? 'hidden' : undefined,
          }}
          data-side={
            cardBox === null
              ? undefined
              : cardSide(cardBox, outlines.door ?? pointBox(doorAt, room))
          }
        >
          {card}
        </Tag>
      )}
      {resets && (
        <ResetView
          onClick={onResetView}
          onSize={onSize}
          style={{ right: (insets?.right ?? 0) + CORNER, bottom: (insets?.bottom ?? 0) + CORNER }}
        />
      )}
      {things.map(({ id, said: words, at }) => (
        <Place
          key={id}
          name={words.more === undefined ? words.title : `${words.title}: ${words.more}`}
          description={words.line}
          at={at}
          data={TOOLS.has(id) ? { 'data-tool': id } : { 'data-object': id }}
          piece={TOOLS.has(id) ? null : pieceOf({ kind: 'object', id: id as RoomObjectId }, view)}
          selected={selectedPiece}
          onSelect={onSelectPiece}
          onFocus={() => setFocused(id)}
          onBlur={() => setFocused((was) => (was === id ? null : was))}
        />
      ))}
      {onDoor.map(({ key, mine, at }) => {
        const piece = plateOf(key, view);
        return (
          <Place
            key={key}
            plate
            name={plateWords(key, mine)}
            description={pieceName(piece)}
            at={at}
            data={{ 'data-plate': key }}
            piece={piece}
            selected={selectedPiece}
            onSelect={onSelectPiece}
            onFocus={() => setFocusedPlate(key)}
            onBlur={() => setFocusedPlate((was) => (was === key ? null : was))}
          />
        );
      })}
      {pills.map(({ key, mine }) => {
        const box = placed.pills[key];
        return (
          <Tag
            key={key}
            id={`pill:${key}`}
            onSize={onSize}
            className="booth-pill"
            style={{ left: box.l, top: box.t }}
          >
            {plateWords(key, mine)}
          </Tag>
        );
      })}
      {requests.map(({ id, at, words }, i) => {
        const box = placed.requests[i];
        // The door's stamp lands as the request reaches the door: on its way there it wears
        // where it goes, and no more. A room that does not say whether a request has arrived
        // has it stamped from the start.
        const stamped = at.arrived !== false;
        // While its card is out, the card names its host: the tag wears the door's stamp
        // alone, and is short enough to stand at the request's side, clear of the door.
        const only = alone(at, words);
        return (
          <Tag
            key={id}
            id={tagName(id, only)}
            onSize={onSize}
            // A request's tag goes with its request, and its size with it.
            forget
            className={classes('booth-request', stamped && words.tone, only && 'alone')}
            style={{ left: box.l, top: box.t }}
            data-request={id}
            data-side={box.side}
          >
            {!only && words.head !== undefined && (
              <span className="booth-request-tool">{words.head}</span>
            )}
            {!only && words.text}
            {stamped && words.stamp !== null && (
              <span className="booth-request-stamp">{words.stamp}</span>
            )}
            {stamped && words.why !== null && (
              <span className="booth-request-why">{words.why}</span>
            )}
          </Tag>
        );
      })}
      {hostTag !== null && placed.host !== null && (
        <Tag
          id="host"
          onSize={onSize}
          className="booth-host"
          style={{ left: middle(placed.host), top: placed.host.b }}
        >
          <span className="booth-host-dot" aria-hidden="true" />
          {hostTag.text}
        </Tag>
      )}
      {badges.map(({ model, live }) => {
        const box = placed.badges[model.id];
        if (box === undefined) return null;
        const maker = makerOf(model);
        // The maker's mark: the demo read it from its builder's folder of makers' logos, which is
        // not in this client (no third-party marks in this repository). So there is none, and
        // the badge says the maker's name in words.
        const mark = undefined;
        return (
          <Tag
            key={model.id}
            id={`badge:${model.id}`}
            onSize={onSize}
            className={classes('booth-badge', live && 'on', box.away && 'away')}
            style={{ left: box.l, top: box.t }}
            data-model={model.id}
          >
            {mark === undefined ? (
              <span className={classes('booth-badge-maker', maker.maker !== 'NVIDIA' && 'other')}>
                {maker.word}
              </span>
            ) : (
              <span className="booth-badge-maker marked">
                <span
                  className="booth-badge-mark"
                  role="img"
                  aria-label={maker.maker}
                  style={maskOf(mark)}
                />
              </span>
            )}
            <span>
              <b className="booth-badge-name">{model.label}</b>
              <small className="booth-badge-line">{badgeLine(model, live, state.switchyard)}</small>
            </span>
          </Tag>
        );
      })}
      {/* The caption's place, and the robot's words': each on the page while it says nothing, so
          that what it says next is read out as it comes. Each beat's caption, and each line's
          bubble, is its own, and pops in; the caption of keys is one through its two states,
          typed and done, and only its words and its color change. The bubble is out of sight
          with the robot. */}
      <div
        className="booth-beat-at"
        role="status"
        style={placed.beat === null ? undefined : { left: middle(placed.beat), top: placed.beat.t }}
      >
        {caption !== null && placed.beat !== null && (
          <Tag
            key={captionName}
            id={beatName}
            onSize={onSize}
            className={classes('booth-beat', beatTight && 'tight', caption.done && 'done')}
            style={{ width: beatWidth }}
          >
            <p className="booth-beat-kicker">{caption.kicker}</p>
            <p className="booth-beat-title">{caption.title}</p>
            <p className="booth-beat-line">{caption.line}</p>
            {caption.keys.map((name, bar) => (
              <KeyBar key={name} name={name} after={bar} />
            ))}
            {caption.dots !== null && <Dots at={caption.dots.at} of={caption.dots.of} />}
          </Tag>
        )}
      </div>
      <div
        className={classes('booth-bubble-at', placed.bubble === null && 'away')}
        role="status"
        style={
          placed.bubble === null ? undefined : { left: middle(placed.bubble), top: placed.bubble.b }
        }
      >
        {bubble !== null && (
          <Tag
            key={bubble}
            id="bubble"
            onSize={onSize}
            className="booth-bubble"
            style={{ '--tx': `${placed.bubble?.tail ?? 0}px` } as CSSProperties}
          >
            {bubble}
          </Tag>
        )}
      </div>
      {refusal !== null && placed.refusal !== null && (
        // The chat says the refusal, to a screen reader too: this is for the eye.
        <Tag
          key={refusal.thing}
          id="refusal"
          onSize={onSize}
          forget
          className="booth-label booth-refusal"
          style={{
            left: middle(placed.refusal),
            top: placed.refusal.b,
            ...(refusal.thing === 'desk' ? { maxWidth: deskWords } : {}),
          }}
          data-thing={refusal.thing}
          aria-hidden="true"
        >
          <span className="booth-label-dot" />
          <b className="booth-label-title">{ROOM_NAMES[refusal.thing]}</b>
          <span className="booth-label-line">{refusal.line}</span>
        </Tag>
      )}
      {said !== null && placed.label !== null && (
        // What its thing's own place says to a screen reader already.
        <Tag
          key={named}
          id="label"
          onSize={onSize}
          className={classes('booth-label', said.inside ? 'in' : 'out')}
          style={{ left: middle(placed.label), top: placed.label.b }}
          aria-hidden="true"
        >
          <span className="booth-label-dot" />
          <b className="booth-label-title">{said.title}</b>
          {said.more !== undefined && <span className="booth-label-more">{said.more}</span>}
          <span className="booth-label-line">{said.line}</span>
        </Tag>
      )}
    </div>
  );
}

// What a thing's label says, as the room stands: its name and what holds of it (roomLabel); and
// for the drop box while it holds the notes, what it holds, as the flat room's tag on it says
// (`more`), which its place says with its name too.
type Said = RoomLabel & { more?: string };

function labelOf(
  id: Thing,
  state: BoothRoomState,
  view: SessionView,
  config: ConfigResponse,
): Said | null {
  const said = roomLabel(id, view, config);
  if (said === null || id !== 'dropbox' || state.dropBox !== 'full') return said;
  return { ...said, more: DROP_BOX_WORDS.full };
}

// The things that stand in the room, as the session has it: the agent once it has a model, its
// desk, the notes and the records, each tool the build holds, the models' homes, Switchyard,
// what each piece put there, and the drop box while there is one. The sandbox brings its
// glass, its camera, its guard, the door, and the Gateway and the safe, neither of which is in
// the room before it; the inference policy the models' lane.
function thingsOf(state: BoothRoomState): Thing[] {
  const has = (piece: PieceName) => state.pieces.includes(piece);
  const there = (on: boolean, ...ids: Thing[]) => (on ? ids : []);
  return [
    ...there(state.built || state.homes.spark || state.homes.cloud, 'robot'),
    'desk',
    'notes',
    'records',
    ...state.tools,
    ...there(state.homes.spark, 'spark'),
    ...there(state.homes.cloud, 'cloud'),
    ...there(state.switchyard, 'switchyard'),
    ...there(has('sandbox'), 'glass', 'camera', 'guard', 'door', 'gateway', 'safe'),
    ...there(has('inference'), 'lane'),
    ...there(has('approvals'), 'lamp'),
    ...there(state.dropBox !== 'absent', 'dropbox'),
  ];
}

// The robot's head, the door and the drop box, which the scene's anchors name twice, by
// themselves and among the room's objects: whichever the scene reports.
function headOf(anchors: Anchors | null): Anchor | undefined {
  if (anchors === null) return undefined;
  if (anchors.robotHead.visible) return anchors.robotHead;
  return anchors.objects.robot ?? anchors.robotHead;
}

function doorOf(anchors: Anchors | null): Anchor | undefined {
  if (anchors === null) return undefined;
  if (anchors.door.visible) return anchors.door;
  return anchors.objects.door ?? anchors.door;
}

// Where a thing stands in the scene, or nowhere while the scene has not said.
function anchorOf(id: Thing, anchors: Anchors | null): Anchor | undefined {
  if (anchors === null) return undefined;
  if (TOOLS.has(id)) return anchors.tools[id as ToolId];
  if (id === 'robot') return anchors.objects.robot ?? headOf(anchors);
  if (id === 'door') return anchors.objects.door ?? doorOf(anchors);
  if (id === 'dropbox') return anchors.objects.dropbox ?? anchors.dropBox ?? undefined;
  return anchors.objects[id as RoomObjectId];
}

const NOWHERE: Anchor = { x: 0, y: 0, visible: false };

// The place of the approval card's box (placeCard), in `area` rather than the whole room:
// beside the door, by its outline where the scene gives one, clear of the panels, and on
// nothing it is to keep off. All it is given, and its answer, are in the room's own px.
function placeCardIn(
  area: Edges,
  given: Omit<Parameters<typeof placeCard>[0], 'door' | 'room'> & { door: Anchor | undefined },
): ReturnType<typeof placeCard> {
  const { door = NOWHERE, doorBox = null, keep = [] } = given;
  // A box in the area's own px, with whatever else it says of itself (a tag's place: Kept).
  const local = <T extends Edges>(box: T | null): T | null =>
    box === null
      ? null
      : { ...box, l: box.l - area.l, t: box.t - area.t, r: box.r - area.l, b: box.b - area.t };
  const spot = placeCard({
    ...given,
    door: { ...door, x: door.x - area.l, y: door.y - area.t },
    doorBox: local(doorBox),
    keep: keep.map((rank) => rank.map(local)),
    room: { w: area.r - area.l, h: area.b - area.t },
  });
  return { ...spot, x: spot.x + area.l, y: spot.y + area.t };
}

// Whether two boxes the card hangs in are one: by the same door, at the same place, as tall.
function sameBox(a: Hung | null, b: Hung | null): boolean {
  if (a === null || b === null) return a === b;
  return a.by === b.by && a.x === b.x && a.foot === b.foot && a.h === b.h;
}

// The door as a box, where the scene outlines none: its point, or the room's right edge, half
// way down, for a door out of sight (placeCard).
function pointBox(door: Anchor | undefined, room: Size): Edges {
  const at = inSight(door) ? door : { x: room.w, y: room.h / 2 };
  return { l: at.x, r: at.x, t: at.y, b: at.y };
}

// Whether a request's tag wears its stamp alone: it has reached the door, and its card is out,
// which names its host (content/roomLabels.ts, requestWords: "Waiting").
function alone(at: { arrived?: boolean }, words: { tone: string }): boolean {
  return words.tone === 'wt' && at.arrived !== false;
}

// Whether the browser says how large it lays a tag out (useTagSize): the card waits for its
// size before it shows. jsdom lays nothing out and says none.
function laidOut(): boolean {
  return typeof ResizeObserver !== 'undefined';
}

// A request's tag by name, among the sizes the browser lays the tags out at (useSizes): one
// name while it wears where it goes, and another once it wears its stamp alone, which is a
// third as wide. The size it had with the one says nothing of the other.
function tagName(id: string, only: boolean): string {
  return only ? `waiting:${id}` : `request:${id}`;
}

// A maker's mark, drawn in the badge's one light color through the mark's own shape. Its address
// stands in quotes: the bundler may hand the file itself as the address, with quotes of its own.
function maskOf(url: string): CSSProperties {
  return { maskImage: `url("${url}")`, WebkitMaskImage: `url("${url}")` };
}

// A caption by name, among the routine words and as an element of the page: its kicker and
// its title. One of keys goes by its bars instead: its title changes as the keys are added,
// and it is one caption through both.
function nameOf({ kicker, title, keys }: Caption): string {
  return `caption:${kicker}: ${keys.length > 0 ? keys.join(', ') : title}`;
}

// The bar of a key that goes into the safe, under the caption's line: whose API key it is, and
// a field in which the key is typed as dots, one after another (KEY_TYPING), once the `after`
// bars before it are typed. The dots are all it shows of a key, and are for the eye: the bar
// reads as its name. It is read, and not filled in: nothing in it takes the focus or a press.
// With calm motion nothing is typed, and the dots are there whole, as they are in a caption
// that is done (BoothWords.css).
function KeyBar({ name, after }: { name: string; after: number }) {
  const each = KEY_TYPING.ms / KEY_TYPING.dots;
  return (
    <p className="booth-beat-key">
      {name}
      <span className="booth-beat-key-dots" aria-hidden="true">
        {Array.from({ length: KEY_TYPING.dots }, (_, dot) => (
          <i
            key={dot}
            style={{
              animationDelay: `${after * KEY_TYPING.ms + dot * each}ms`,
              animationDuration: `${each}ms`,
            }}
          />
        ))}
      </span>
    </p>
  );
}

// The caption's dots, one for each of the sandbox's beats: those played, the one playing, and
// those to come.
function Dots({ at, of }: { at: number; of: number }) {
  const look = (i: number) => (i === at ? 'now' : i < at ? 'on' : '');
  return (
    <div className="booth-beat-dots" aria-hidden="true">
      {Array.from({ length: of }, (_, i) => (
        <i key={i} className={look(i)} />
      ))}
    </div>
  );
}
