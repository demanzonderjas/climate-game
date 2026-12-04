import { artUrl } from '../components/Art';
import { fmt, type Strings } from '../i18n';
import { hold, play, step, voice, type Ground, type Opt, type SoundName } from '../lib/sound';
import { grade } from '../state/age';
import { forgetHalfway } from '../state/halfway';
import { scoped } from '../state/profiles';
import { forgetSeen } from './houseKit';
import {
  BOAT_SEAT, boatBob, boatBox, drawArrow, drawBoat, drawFish, drawKid, drawMill, drawPier, drawSpot, drawStall, drawThirst, drawWheel, ellipse, faceUrl, INK, LOOKS, mix,
  type Look, type Pose,
} from './draw';
import { KANJER, type Animal, type Geo } from './geo';
import { ISLE_HEALTH, ISLE_JOBS } from './isles';
import { CLOTHES_ISLE, dressFor, lookOf, partOf, PRICES, type Style } from './looks';
import { drawPerson, drawPoof, faceOf, lightPerson, loadDoll, lookEmote, onPerson, poofIn, speaks } from './doll';
import { poseOf, roam } from './wander';
import { drawRelief, drawSnowTufts, glacierLift, hillRises } from './relief';
import { drawRise, groundUnder, liftAt, ridgeLift, type Ridge, type Rise } from './rise';
import * as M from './map';
import { roomText, type Room, type RoomSpot } from './rooms';
import { animalH, KID, plantH, SIZE } from './sizes';
import { drawWeather, fadeOf, lasts, pickWeather, WX_DEFAULT, type Wx } from './weather';

/** A fish in the sea: it swims up, leaps `hops` times along a line and dives under again. */
type Fish = {
  x: number; y: number; dir: number; span: number; height: number; hops: number;
  period: number; off: number; size: number; colour: string; fin: string;
};

// The island game: one canvas, one loop. React only shows the HUD on top (see World.tsx).
//
// This class is the game on Kanjereiland, the first island. Walking, carrying, the camera,
// the shop, flowers and animals are the same on every island; what is different (the jobs,
// what stands where) sits in the methods marked "island". The other islands replace exactly
// those: see isle.ts.

const SAVE_KEY = 'klimaatkanjers.world.v5';
/** How far the player can zoom, on top of the zoom that fits the screen; step 2 is the normal view. */
const ZOOMS = [0.6, 0.78, 1, 1.25, 1.55];
const ZOOM_KEY = 'kk-zoom';
function zoomSaved() {
  try {
    const n = Number(localStorage.getItem(ZOOM_KEY));
    return Number.isInteger(n) && n >= 0 && n < ZOOMS.length && localStorage.getItem(ZOOM_KEY) !== null ? n : 2;
  } catch {
    return 2;
  }
}

const SPEED = 190; // world units per second
/**
 * The bike under the player, measured on its picture `bike-frame` (640 units across): the axles, the crank
 * and the saddle. `K` turns those units into the world; the wheels are drawn (and turn) by themselves.
 */
const BK = 0.165;
const BIKE = {
  r: 130 * BK, // wheel
  axle: 180 * BK, // from the middle to each axle
  crank: [5 * BK, -(130 - 10) * BK] as const, // from the ground under the middle
  seat: [-65 * BK, -(130 + 245) * BK + 22] as const, // where the kid's own (0, 0) goes: hips on the saddle
  img: { x: -320 * BK, y: -(130 + 460) * BK, size: 640 * BK },
};
const REST = 0.22; // seconds of standing still before an action button comes up
const BODY = 13; // radius of the player for bumping into things
const GROW_TIME = 24; // seconds from watered sapling to full tree

// Every job takes a few steps. A planting place counts up: three scoops make a hole,
// then comes the sapling, then the water. A windmill counts up per part: put it in
// place, then tighten it twice.
const HOLE = 3;
const PLANTED = 4;
const WATERED = 5;
const RISE = 1.5; // seconds a windmill takes to go up, part by part
const PULLS = 3; // pulls on the factory lever
const HOP = 0.45; // seconds to hop on or off the boat
const SAIL = 1.5; // seconds the boat takes to sail out of (or into) view
const POOF_HOP = 0.9; // from further away you poof into the boat: gone in a puff, the view glides over, poof on board
const POOF_FAR = 140; // further from the boat than this, you poof instead of hopping

export type QuestId = 'litter' | 'trees' | 'wind' | 'factory' | 'done';
/** Who is talking: Bo, or someone who lives on the island (by their id). */
export type Speaker = string;
type ActionKind =
  | 'pick' | 'throw' | 'take' | 'dig' | 'plant' | 'water' | 'fill' | 'enter' | 'build' | 'lever'
  | 'sow' | 'lift' | 'shop' | 'talk' | 'greet' | 'boat' | 'isle' | 'poke' | 'fruit' | 'feed' | 'house' | 'grab';
/** Tools small enough to hold in one hand like any small thing (a key), not by a long handle like the shovel. */
const SMALL_TOOLS = new Set(['sleutel']);
/** What fruit you carry to an animal is called (its `art` says which fruit). */
const FOOD_TAG = 'food';
/** The tag of a small animal in your arms: `pet:` and its id. */
const PET_TAG = 'pet:';
/** Animals up to this tall can be picked up; bigger ones (a sheep, a cow, a polar bear) are only petted. */
const PET_LIFT = 54;
/** These are petted, never picked up: you don't grab a bee. */
const NO_LIFT = new Set(['bee']);
/** Which fallen fruit each animal likes, by the animal's picture. Animals not listed eat none of it. */
const FOOD: Record<string, string[]> = {
  'g-squirrel': ['g-acorn', 'g-pinecone'],
  'g-rabbit': ['g-apple', 'g-pear'],
  'g-bird': ['g-apple', 'g-pear'],
  'g-hedgehog': ['g-apple'],
  varken: ['g-apple', 'g-pear', 'g-acorn'],
  koe: ['g-apple'],
  schaap: ['g-apple', 'g-pear'],
  kip: ['g-apple', 'g-pear'],
  mus: ['g-apple'],
};
/** Does this animal (by its picture) eat any fruit at all? Where none does, there is nothing to feed. */
export const eatsFruit = (art: string) => art in FOOD;
/** Flying animals that keep hovering in the air; every other flyer is a bird and sits on the ground between flights. */
const HOVERS = new Set(['g-butterfly', 'bee', 'libel']);
const hovers = (a: { art: string; fly?: boolean }) => !!a.fly && HOVERS.has(a.art);
const isBird = (a: { art: string; fly?: boolean }) => !!a.fly && !HOVERS.has(a.art);
/** Each bird's pictures in the air, all facing right: wings up, wings down. One frame: it flaps by squashing it. */
const FLY_FRAMES: Record<string, string[]> = {
  'g-bird': ['g-bird-fly1', 'g-bird-fly2'],
  mus: ['mus-fly1', 'mus-fly2'],
  duif: ['duif-fly1'],
  sneeuwuil: ['sneeuwuil-fly1', 'sneeuwuil-fly2'],
  papegaaiduiker: ['papegaaiduiker-fly1', 'papegaaiduiker-fly2'],
  kievit: ['kievit-fly1', 'kievit-fly2'],
  ijsvogel: ['ijsvogel-fly1', 'ijsvogel-fly2'],
};
/** Animal pictures that look to the left (the rest look right). */
export const FACES_LEFT = new Set(['mus', 'papegaaiduiker', 'g-duck', 'kievit', 'meerkoet', 'ijsvogel', 'bever']);
/**
 * Animals whose picture sits still (a portrait, also used in puzzles and the book) and that have a second one on
 * the move: an animal living on the island, walking about or running from you, is drawn with that one.
 */
const ON_FOOT: Record<string, string> = { polarbear: 'polarbear-loopt', poolvos: 'poolvos-loopt', zeehond: 'zeehond-loopt' };
export const onFoot = (art: string) => ON_FOOT[art] ?? art;
/** How a bird in the air looks this moment: which picture, and how much it is squashed (one-frame flappers). */
const wingFrame = (art: string, beat: number, glide: boolean): { id: string; squash: number } | null => {
  const frames = FLY_FRAMES[art];
  if (!frames) return null;
  // Wings beat about seven times a second; coming in to land it holds them up and spread.
  const down = !glide && Math.floor(beat * 14) % 2 === 1;
  if (frames.length > 1) return { id: frames[down ? 1 : 0], squash: 1 };
  return { id: frames[0], squash: down ? 0.8 : 1 };
};
/**
 * An animal roaming its island: it goes from (x, y) to (tx, ty), leaving at `t0` and taking `dur` seconds,
 * then stays put until `until`. `flight`: a bird flying this leg instead of hopping. `then`: where it goes
 * next for sure (the other side of a zebra crossing).
 */
type Pos = { x: number; y: number; lift: number; flip: boolean; rot?: number; wings?: { beat: number; glide: boolean } };
/**
 * A leaper's round: it glides along under the surface, then leaps out of the water LEAPS times in a row and
 * goes back the other way. Seconds and pixels.
 */
const LEAP = { under: 3.6, hop: 1.2, gap: 0.5, leaps: 3, underRun: 170, hopRun: 165, gapRun: 30, height: 50 };
const LEAP_ROUND = LEAP.under + LEAP.leaps * LEAP.hop + (LEAP.leaps - 1) * LEAP.gap;
const LEAP_RUN = LEAP.underRun + LEAP.leaps * LEAP.hopRun + (LEAP.leaps - 1) * LEAP.gapRun;
/** Where a leaper is: `hop` is how far it is through a leap (null: under water), `out`/`in` how far its splashes are. */
type LeapPos = { x: number; y: number; dir: number; hop: number | null; under: number; out: number | null; in: { q: number; x: number } | null };
type Roam = { x: number; y: number; tx: number; ty: number; t0: number; dur: number; until: number; flip: boolean; flight?: boolean; then?: [number, number] };
/** Fallen fruit draws an animal from this far away; it sets off this long after the fruit lands, and eats this long. */
const FETCH_FAR = 650;
const FETCH_WAIT = 0.4;
const FETCH_EAT = 1.2;
/** How close you have to be to a flower to lift it out of the ground. */
const LIFT_NEAR = 44;
/** Seconds a sown flower takes to come up: seeds in the earth, a sprout, then the flower getting taller. */
const FLOWER_GROW = 30;
/** A thing you just poked can't be poked again for this long (seconds): no frantic shaking. */
const POKE_REST = 1;
/** How tall the rainbow of a healed island is. */
const RAINBOW_H = 165;
/** What can fall out of a tree when you shake it, by the tree's picture. */
const FRUIT: Record<string, string[]> = {
  tree: ['g-apple', 'g-pear', 'g-acorn'],
  'g-pine': ['g-pinecone'],
  'g-snowpine': ['g-pinecone'],
  palm: ['g-coconut'],
  'g-palm': ['g-coconut'],
};
/** How often a shake makes something fall. */
const FRUIT_CHANCE = 0.4;
/** How long a fallen fruit stays on the ground (seconds), and how long its fall takes. */
const FRUIT_LIFE = 60;
const FRUIT_FALL = 0.6;
/**
 * Something that is just there (a tree, a house, an animal you know), but still does something
 * fun when you poke it: it wobbles, and you hear a short line about it. It never gets in the way
 * of real work: anything else close by goes first.
 */
export type Poke = {
  /** Tells it apart from everything else, and keeps its wobble. */
  key: string; x: number; y: number; tall: number; art: string;
  /** What the button says, see `world.poke.labels`. */
  verb: keyof Strings['world']['poke']['labels'];
  how: 'shake' | 'hop' | 'bounce' | 'spin';
  /** The lines to say, by picture (see `world.poke.things`); or the animal. */
  say?: string; animal?: string; bin?: string;
  colour?: string;
  /** Poking it opens a screen of its own instead (the compost heap on the farm). */
  open?: Place;
  /** Half its width, for pointing at something wider than it is tall (see `Engine.wideOf`). */
  wide?: number;
};
/**
 * What a thing sounds like when it is picked up or put down, by a word in the name of its picture (or
 * of the kind of litter it is). The first that fits counts; anything else makes a soft "flip".
 */
const CARRY_SOUND: [RegExp, SoundName][] = [
  [/glas|jar|pot|bokaal|lamp|mug|mok/, 'clink'],
  [/can|blik|bucket|emmer|sleutel|key|schop|shovel|broom|bezem|schaar|scissors|wrench|harness|tuig|panel|paneel|cable|kabel|kruiwagen|koevoet/, 'clank'],
  [/crate|krat|kit|box|doos|pakket|kist|log|hout|turbine|vlees|meat|kaas|brood|bread|core|kern/, 'thud'],
  [/egg|^ei$|eieren|nut|noot|acorn|eikel|cone|kokos|coconut|schelp|shell|steen|koraal|bottle|fles|toothbrush|pen$/, 'tok'],
  [/peel|schil|mest|manure|compost|net|vis|fish|worm|banana|banaan|apple|appel|klokhuis|slipper|sedum|klei|sponge|balloon/, 'squish'],
  [/paper|papier|krant|news|bag|zak|zaad|seed|leaf|blad|leaves|carton|karton|doosje|straw|rietje|wrapper|plastic|chips|klaver|clover|tarwe|wheat|schoof|hooi|bloem|flower|logboek|logbook|book|boek|envelope|drawing|juice/, 'rustle'],
  [/carrot|wortel|aardappel|potato|pompoen|pumpkin|bonen|beans|crop|oogst/, 'pluck'],
];
/** Tools that have a sound of their own while the player's hands are busy with them, by picture. */
const TOOL_SOUND: Record<string, SoundName> = { schaar: 'snip', scissors: 'snip', bezem: 'sweep', broom: 'sweep', pomp: 'pump', pump: 'pump', hamer: 'hammer' };

/** A patch of ground that counts as the thing itself when you point at it: a lake, a rink, a field. */
export type Zone = { x: number; y: number; rx: number; ry: number };
/** Places that open a screen of their own; 'name' is the screen where an animal gets a name. */
export type Place = 'boat' | 'shop' | 'workshop' | 'name' | 'puzzle' | 'house' | 'market' | 'compost' | 'hotel' | 'truck' | 'kaas' | 'melken' | 'slagerij' | 'slakken' | 'sum' | 'stake' | 'board' | 'core' | 'albedo' | 'glass' | 'cave' | 'match' | 'thennow' | 'lake' | 'race' | 'sledrun' | 'logbook' | 'radio' | 'thermo' | 'power' | 'snowman' | 'pole' | 'meter' | 'diary' | 'jam' | 'water' | 'reef';
/**
 * Something to do on one of the later islands. The island fills in what the button says;
 * `op` and the numbers tell the island what was pressed.
 */
export type IsleAct = {
  op: string; job: number; i?: number; id?: string;
  label: string; art: string; done?: number; of?: number;
  /** Which thing out of a load it uses (the farm's wheelbarrow): handed over as if carried. */
  from?: number;
  /** How tall the thing is, so the button stays clear of it. */
  tall: number;
  /** Somebody standing at (x, y): pointed at by their body, lit up with an outline. */
  person?: boolean;
  /** The thing to point at, when it is not where you stand to use it (a ship in the water, used from the quay). */
  hit?: { x: number; y: number; tall: number; wide?: number };
  /** Half its width, when it is wider than most things of its height (a building, a ship, a stall). */
  wide?: number;
  /** Its picture, drawn plainly standing on (x, y) at this height: then only the picture itself counts when pointing. */
  pic?: { art: string; h: number; open?: boolean };
  /** Ground that belongs to it: tapping anywhere on it is tapping the thing (the whole skating rink, not just its flag). */
  zone?: Zone;
};
/** How long a name for an animal may be. */
export const PET_NAME_MAX = 12;

/** Pictures used for the people you can talk to. */
export const PORTRAITS: Record<string, string> = { bo: 'bo-happy' };

/** What lies over the game on the screen (see World.tsx): Bo's tip keeps clear of these. */
const HUD_PARTS = '.w-top > *, .w-menu__panel, .w-right, .w-quest, .w-steps, .w-onward, .w-holding, .w-drop, .w-reward, .w-toast, .w-debug, .w-action';
/** The picture of someone who talks: Bo's illustration, or a face drawn from how a person looks. */
export function portrait(who: string): string {
  const look = LOOKS[who as keyof typeof LOOKS];
  return look ? faceOf(look) : PORTRAITS[who] ?? PORTRAITS.bo;
}

export type Hud = {
  /** Whether the player can zoom further in, and out. */
  zoom: { in: boolean; out: boolean };
  started: boolean;
  health: number;
  /** The job at hand: its name, how far it is, and a key that changes when the job does. */
  title: string;
  jobKey: string;
  /** Everything on this island is done. */
  allDone: boolean;
  count: number;
  total: number;
  /** The thing in the player's hands that needs a choice (which bin?), shown while they are near. */
  holding: { art: string; name: string; ask: string } | null;
  /** The player holds something that can be put down right here: its picture, for the drop button. */
  /** `nudge`: you just tried something with full hands, so the button wiggles. */
  drop: { art: string; nudge?: boolean } | null;
  /**
   * What the action button does right now: its text, its picture and how far a job of
   * several presses is. The button sits next to the thing itself, at (x, y) on screen,
   * above it or (when `below`) under it.
   */
  action: { label: string; art: string; done: number; of: number; x: number; y: number; below: boolean } | null;
  /** The steps of the job the player is busy with. */
  steps: { text: string; done: boolean }[];
  dialog: { who: Speaker; name: string; face: string; text: string } | null;
  /** A short message; `good` for praise, otherwise a hint about what is missing. */
  /** `out` for the last moment, while it fades away. */
  toast: { text: string; good: boolean; out: boolean } | null;
  animals: string[];
  /** The names the player gave to animals. */
  names: Record<string, string>;
  /** The animals of this island, for the animal book. */
  book: { id: string; art: string; name: string; ideas: readonly string[] }[];
  finished: boolean;
  /** Which island this is (0 is Kanjereiland), and how every island is doing. */
  isle: number;
  /** Per island: how healthy, whether the boat may go there, and how many of its jobs are finished. */
  isles: { health: number; open: boolean; done: number }[];
  /** The words on the screen that says the island is healthy. */
  finish: { title: string; body: string };
  /** Climate points to spend in the shop. */
  points: number;
  /** Clothes bought in the shop. */
  owned: string[];
  /** The player rides a bike: a bell to ring. */
  bell: boolean;
  /** A happy announcement: a new animal on the island. */
  reward: { art: string; text: string } | null;
  /**
   * What the mouse is over in the world, so the cursor can show what a click does:
   * walk there, or walk to that thing and use it. `close` when the action button is already showing.
   */
  cursor: { mode: 'walk'; art: string } | { mode: 'act'; art: string; label: string; close: boolean } | null;
  /** The weather right now, for the badge at the top right. */
  weather: Wx | null;
  /** Something new was done since the Doe-boek was last opened. */
  bookNew: boolean;
};

/** The one thing the player has in their hands. There is no backpack: everything goes step by step. */
type Carry =
  /** `item` is set for litter the wind blew in later (see `Save.strays`). */
  | { kind: 'litter'; id: string; item?: M.ItemId } | { kind: 'sapling' } | { kind: 'kit' }
  /** Sam's shovel, and the watering can from the pond (`empty` until you fill it). Both can be put down. */
  | { kind: 'shovel' } | { kind: 'can'; empty?: true }
  /** A flower to plant: a bag of seeds from the shop, or (`dug`) a flower lifted out of the ground. */
  | { kind: 'seed'; art: string; dug?: boolean }
  /** Anything on a later island: `art` is its picture, `tag` says what it is for. */
  /** `n`: how many there are, when one hand carries a bunch (a bed of three carrots); one when left out. */
  | { kind: 'thing'; art: string; tag: string; n?: number };
/** Anything that can be in the player's hands: what they carry, or a tool they are using. */
export type Held = Carry | { kind: 'wrench' } | { kind: 'tool'; art: string };
export type { Carry };
/** Something lying where the player put it down. */
/** `flip`: drawn mirrored, the way it looked in the hands when it was put down. */
type Dropped = { carry: Carry; x: number; y: number; isle: number; flip?: boolean };
/** A dropped thing is known by where it lies. */
const dropKey = (d: { x: number; y: number }) => `drop-${d.x}-${d.y}`;
/** Something flying through the air for a moment: picked up, thrown away, planted. */
/** `scale`: smaller than it is in your hands (a ladybug flying into the jar). */
type Flight = { t0: number; dur: number; from: { x: number; y: number }; to: () => { x: number; y: number }; item: Held; done?: () => void; scale?: number };
/** The player busy with their hands: digging, pouring water, filling the can, tightening a bolt. */
type Anim = {
  kind: 'dig' | 'pour' | 'dip' | 'turn' | 'shake'; t0: number; dur: number; item: Held; done?: () => void;
  /** A dip with a place: the can leaves the hands, goes under water there and comes back full. `fx`: the sounds and splashes already done. */
  at?: { x: number; y: number }; fx?: number;
};
/** Water pouring from a can in an arc onto (tx, ty), for `dur` seconds (see Engine.drawStream). */
type Stream = { t0: number; tx: number; ty: number; dur: number; look?: StreamLook };
/** The colours of a stream: water by default; the farm pours compost the same way, in brown. */
export type StreamLook = { edge: string; main: string; shine: string; drop: string; ring: string; splash: string };
const WATER: StreamLook = { edge: 'rgba(31,51,80,.35)', main: '#3fa9f5', shine: 'rgba(235,250,255,.95)', drop: '#9fdcff', ring: 'rgba(200,235,255,.8)', splash: '#9edcff' };
/** How long filling the can in the pond takes, and its steps (as parts of it): out, under water, up again, back. */
const DIP = 1.9;
const DIP_IN = 0.2;
const DIP_UP = 0.62;
const DIP_BACK = 0.8;
/** How long pouring water from the can takes. */
export const POUR = 1.5;
export type Save = {
  started: boolean;
  /** The island the player is on: 0 is Kanjereiland. */
  at: number;
  /** What has been done on the later islands, by the island's id. */
  isles: Record<string, IsleState>;
  x: number;
  y: number;
  carry: Carry | null;
  /**
   * Things the player put down on the ground (the drop button), by island: they lie there until picked up again.
   * Nothing goes from one island to the next: sailing away leaves what you hold by the pier.
   */
  dropped?: Dropped[];
  picked: string[];
  sorted: string[];
  /**
   * New litter the wind blows onto Kanjereiland now and then, once the first clean-up is done.
   * It is not part of any job: cleaning it up just earns points again.
   */
  strays: { id: string; item: M.ItemId; x: number; y: number }[];
  /** How many strays ever came, so each one gets an id of its own. */
  strayNo: number;
  /** Work done on each planting place, see HOLE, PLANTED and WATERED. */
  spots: number[];
  /** Per building place on the hill: 1 when its windmill stands. */
  mills: number[];
  /** Sam's shovel and watering can. */
  tools: boolean;
  lever: number;
  factoryOff: boolean;
  animals: string[];
  /** Names the player made up for animals; an animal without one just goes by what it is. */
  names: Record<string, string>;
  /** Where the player last put an animal down, by `island:id`: it lives on from there. */
  homes?: Record<string, [number, number]>;
  /** Climate points: earned with good deeds, spent in the shop. */
  points: number;
  /** Bo has explained what points are for. */
  toldPoints: boolean;
  /** The job whose explanation (the tip above its goal) has been up from start to end. */
  told?: string;
  owned: string[];
  /**
   * Flowers the player bought and planted. `grow` goes from 0 (just sown) to 1 (in flower) by itself,
   * see FLOWER_GROW; without it the flower is fully grown (a moved flower, or one from an older save).
   */
  gifts: { art: string; x: number; y: number; isle?: number; grow?: number }[];
  /** Special plants that already came out of a surprise package. */
  found: string[];
  /** Kanjereiland's own flowers (by their place in M.FLOWERS) that were dug up and moved: they are gifts now. */
  wild: number[];
  /** Older saves: how often the game in each house on Kanjereiland was played. Now kept in `rooms`. */
  houses: number[];
  /** How often the game in a building was played to the end, by the building (see `roomSave`). */
  rooms: Record<string, number>;
  /** Pick-ups left until the next sum comes first (see `sumGate`), and how many sums were solved. */
  sumIn?: number;
  sums?: number;
  /**
   * Little things the player did at least once, for the Doe-boek (see doeboek.ts): `<island>:<what>`,
   * such as `2:shake` (shook a tree on the farm) or `0:surprise`. Shop things count on island 0.
   */
  deeds?: string[];
  /** How many deeds there were when the Doe-boek was last opened: more now means something new is in it. */
  bookSeen?: number;
  /** Which row of islands the save counts in (see ROW): places in the row are kept in `at`, `gifts`, `dropped` and `deeds`. */
  row?: number;
};

/**
 * The row of islands, as the saves know it. 2: Waterland came in at place 4, before the Koraalzee, so in
 * an older save everything kept by place from 4 on moves one place along.
 */
const ROW = 2;
const ROW_NEW_AT = 4;

/**
 * A sum in pictures, to solve before picking something up: `a.n` of one thing plus (or minus) `b.n` of
 * another (for minus, the same thing: some of them are taken away). `choices` are the numbers to pick from.
 */
/** A sum in pictures. For `×`: `a.n` groups of `b.n` of the same picture. */
export type SumSpec = { a: { art: string; n: number }; b: { art: string; n: number }; op: '+' | '-' | '×'; answer: number; choices: number[] };

/** Everything done on one of the later islands. */
export type IsleState = {
  /** Bo has told what is wrong here. */
  seen: boolean;
  x: number;
  y: number;
  /** Per job, in the order of the island's jobs: how far it is (what the numbers mean depends on the kind of job). */
  jobs: number[][];
  /** Things that were picked up, by their id. */
  picked: string[];
  /** Tools the people on the island gave you, by the job they are for. */
  tools: number[];
  /** The job whose explanation (the tip above its goal) has been up from start to end. */
  told?: string;
  /** The ids of the island's jobs, in the order `jobs` has them (so a job can move without its progress moving). */
  ids?: string[];
  /** On a farm island: the beds, the animals and what lies in the market crates (see farm.ts). */
  farm?: unknown;
  /** On the ice island: see ice.ts. */
  ice?: unknown;
  /** On Waterland: see waterland.ts. */
  water?: unknown;
  /** On the Koraalzee: see reef/base.ts. */
  reef?: unknown;
};

/** From this far away the name of an animal you know starts to show. */
const PET_NEAR = 170;

/** What came out of a surprise package. */
export type Prize = { kind: 'plant'; art: (typeof M.SURPRISE.plants)[number] } | { kind: 'clothes'; id: string };

export type Inter = {
  kind: ActionKind; x: number; y: number; d: number;
  i?: number; id?: string; bin?: M.BinId; npc?: M.NpcId; animal?: string; isle?: IsleAct; poke?: Poke;
  /** Half its width for pointing, when the usual guess from its height is too narrow. */
  wide?: number;
};
export type Offer = (kind: ActionKind, x: number, y: number, range: number, extra?: Partial<Inter>) => void;
/** Tells one thing to do from another, wherever the player stands. */
const keyOf = (a: Inter) =>
  [a.kind, a.i, a.id, a.bin, a.npc, a.animal, a.isle?.op, a.isle?.job, a.isle?.i, a.isle?.id, a.poke?.key].join('|');
/** How tall each kind of thing is, so buttons stay clear of it and the mouse can point at all of it. */
const TALL: Record<ActionKind, number> = {
  pick: 40, throw: 90, take: 50, dig: 26, plant: 26, water: 62, fill: 16, enter: 168, build: 30,
  lever: 100, talk: 86, greet: 74, boat: 30, sow: 10, lift: 50, shop: 152, isle: 0, poke: 0, fruit: 30, feed: 74, house: 150, grab: 40,
};
export type Circle = { x: number; y: number; r: number };
type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number; colour: string };
type Puff = { x: number; y: number; vx: number; age: number; size: number };

export function freshSave(): Save {
  return {
    started: false, at: 0, isles: {}, x: M.START.x, y: M.START.y, carry: null, picked: [], sorted: [], strays: [], strayNo: 0,
    spots: M.SPOTS.map(() => 0), mills: M.MILLS.map(() => 0),
    tools: false, lever: 0, factoryOff: false, animals: [], names: {},
    points: 1, toldPoints: false, owned: [], gifts: [], found: [], wild: [], houses: M.HOUSES.map(() => 0), rooms: {},
    row: ROW,
    dropped: [{ carry: { kind: 'can', empty: true }, x: M.CAN.x, y: M.CAN.y, isle: 0 }],
  };
}

/** Kanjereiland's shovel and watering can are real things: a save from before that gets them back. */
function treeTools(s: Save) {
  const has = (kind: 'shovel' | 'can') => s.carry?.kind === kind || (s.dropped ?? []).some((d) => d.isle === 0 && d.carry.kind === kind);
  s.dropped ??= [];
  if (!has('can')) s.dropped.push({ carry: { kind: 'can', empty: true }, x: M.CAN.x, y: M.CAN.y, isle: 0 });
  if (s.tools && !has('shovel')) {
    const sam = M.NPCS.find((n) => n.id === 'sam')!;
    s.dropped.push({ carry: { kind: 'shovel' }, x: sam.x + 40, y: sam.y + 20, isle: 0 });
  }
}

/** A planted flower is known by where it stands: no two share a place. */
function giftKey(g: { x: number; y: number }): string {
  return `gift-${g.x}-${g.y}`;
}

export function loadSave(): Save {
  try {
    const raw = localStorage.getItem(scoped(SAVE_KEY));
    if (raw) {
      const kept = JSON.parse(raw) as Partial<Save>;
      const s: Save = { ...freshSave(), ...kept };
      if ((kept.row ?? 1) < ROW) {
        const moved = (place: number) => (place >= ROW_NEW_AT ? place + 1 : place);
        s.at = moved(s.at);
        s.gifts = s.gifts.map((g) => (g.isle === undefined ? g : { ...g, isle: moved(g.isle) }));
        s.dropped = s.dropped?.map((d) => ({ ...d, isle: moved(d.isle) }));
        s.deeds = s.deeds?.map((d) => d.replace(/^\d+(?=:)/, (place) => String(moved(Number(place)))));
        s.row = ROW;
      }
      treeTools(s);
      return s;
    }
  } catch {
    // Broken or blocked storage: just start a new game.
  }
  return freshSave();
}

/** A smooth closed shape through the middle of each pair of points. */
function blob(points: [number, number][]): Path2D {
  const path = new Path2D();
  const n = points.length;
  const mid = (a: [number, number], b: [number, number]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const first = mid(points[n - 1], points[0]);
  path.moveTo(first[0], first[1]);
  for (let i = 0; i < n; i++) {
    const m = mid(points[i], points[(i + 1) % n]);
    path.quadraticCurveTo(points[i][0], points[i][1], m[0], m[1]);
  }
  path.closePath();
  return path;
}

/**
 * The part of a picture below the drawing that is empty (0-1). Things are drawn
 * with this cut off, so they stand on the ground instead of floating above it.
 */
/** The picture beside the walking cursor while riding something (on foot: the shoes). */
const RIDE_ICON: Record<string, string> = { bike: 'bike', tractor: 'tractor', sled: 'hondenslee', punt: 'punter', canoe: 'kano', swim: 'wear-flippers' };

/** A picture's shape, small: which of its pixels are solid. For pointing at the thing itself, not the air around it. */
type Shape = { w: number; h: number; solid: Uint8Array };
function shapeOf(img: HTMLImageElement): Shape | null {
  try {
    const w = 96;
    const h = Math.max(1, Math.round((w * img.naturalHeight) / img.naturalWidth));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(img, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;
    const solid = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) solid[i] = data[i * 4 + 3] > 90 ? 1 : 0;
    return { w, h, solid: closeGaps(solid, w, h, 5) };
  } catch {
    return null;
  }
}

/** For every pixel, how far it is from the nearest pixel where `from` is set (two-sweep chamfer). */
function distTo(from: (i: number) => boolean, w: number, h: number): Float32Array {
  const d = new Float32Array(w * h);
  for (let i = 0; i < d.length; i++) d[i] = from(i) ? 0 : 1e6;
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 1e6 : d[y * w + x]);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (d[i]) d[i] = Math.min(d[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.41, at(x + 1, y - 1) + 1.41);
    }
  for (let y = h - 1; y >= 0; y--)
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      if (d[i]) d[i] = Math.min(d[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.41, at(x - 1, y + 1) + 1.41);
    }
  return d;
}

/**
 * The gaps inside a picture count as the thing too: the space under a table, between a stool's legs,
 * behind a fence. A ball of radius `r` pixels rolls in from the edge of the image; whatever it cannot
 * reach (gaps narrower than the ball, or closed in all round) becomes solid.
 */
function closeGaps(solid: Uint8Array, w: number, h: number, r: number): Uint8Array {
  const near = distTo((i) => solid[i] === 1, w, h);
  // Where the ball's middle can be, and from the edge of the image which of those it can get to.
  const seen = new Uint8Array(w * h);
  const queue: number[] = [];
  for (let x = 0; x < w; x++) for (const y of [0, h - 1]) queue.push(y * w + x);
  for (let y = 0; y < h; y++) for (const x of [0, w - 1]) queue.push(y * w + x);
  while (queue.length) {
    const i = queue.pop()!;
    if (seen[i] || near[i] <= r) continue;
    seen[i] = 1;
    const x = i % w;
    const y = (i - x) / w;
    if (x > 0) queue.push(i - 1);
    if (x < w - 1) queue.push(i + 1);
    if (y > 0) queue.push(i - w);
    if (y < h - 1) queue.push(i + w);
  }
  // Everything the ball covers on its way is outside; the rest is the thing.
  const out = distTo((i) => seen[i] === 1, w, h);
  const filled = new Uint8Array(w * h);
  for (let i = 0; i < filled.length; i++) filled[i] = solid[i] || out[i] > r ? 1 : 0;
  return filled;
}

/** The picture drawn in yellow, for the glow around the thing the pointer is on. */
function glowOf(img: HTMLImageElement): HTMLCanvasElement {
  const w = 240;
  const h = Math.max(1, Math.round((w * img.naturalHeight) / img.naturalWidth));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, w, h);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(0, 0, w, h);
  return canvas;
}

function emptyBelow(img: HTMLImageElement): number {
  try {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(img, 0, 0, size, size);
    const data = ctx.getImageData(0, 0, size, size).data;
    for (let y = size - 1; y >= 0; y--) {
      // A row counts when it has more than a sliver of solid pixels.
      let solid = 0;
      for (let x = 0; x < size; x++) if (data[(y * size + x) * 4 + 3] > 200) solid += 1;
      if (solid >= 3) return (size - 1 - y) / size;
    }
  } catch {
    // No access to the pixels: draw the picture as it is.
  }
  return 0;
}

export const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);

/** How many of Kanjereiland's four jobs (litter, trees, wind, factory) are finished. */
export function kanjerJobs(s: Save): number {
  if (s.sorted.length < M.LITTER.length) return 0;
  if (s.spots.filter((n) => n >= WATERED).length < M.SPOTS.length) return 1;
  if (s.mills.filter((m) => m >= 1).length < M.MILLS.length) return 2;
  return s.factoryOff ? 4 : 3;
}

/** Does Oma's shop sell this seed yet? Its island must be open and enough jobs there finished. */
export function seedOpen(seed: (typeof M.SEEDS)[number], isles: Hud['isles']): boolean {
  const isle = isles[seed.isle ?? 0];
  return isle?.open === true && isle.done >= (seed.after ?? 0);
}

/** How healthy Kanjereiland is (0-100), worked out from what was done there. */
export function kanjerHealth(s: Save): number {
  return (
    s.sorted.length * M.HEAL.litter +
    s.spots.filter((n) => n >= WATERED).length * M.HEAL.tree +
    s.mills.filter((m) => m >= 1).length * M.HEAL.mill +
    (s.factoryOff ? M.HEAL.factory : 0)
  );
}
const litterById = (id: string) => M.LITTER.find((l) => l.id === id)!;
/** Which bin every kind of litter goes in. */
const BIN_OF = Object.fromEntries(M.LITTER.map((l) => [l.item, l.bin])) as Partial<Record<M.ItemId, M.BinId>>;
/** What a piece of litter in your hands is: one from the start, or one the wind blew in. */
const litterItem = (c: { id: string; item?: M.ItemId }) => c.item ?? litterById(c.id).item;
/** Most pieces of blown-in litter that lie around at once. */
const STRAYS_MAX = 3;
/** Seconds of play between two gusts that blow in new litter: at least, and how much longer it may take. */
const STRAY_WAIT = 45;
const STRAY_SPREAD = 35;
/** Seconds a blown-in piece tumbles over the grass before it lies still. */
const STRAY_TUMBLE = 1.6;

export class Engine {
  protected canvas: HTMLCanvasElement;
  protected t: Strings;
  protected onHud: (hud: Hud) => void;
  protected onPlace: (place: Place, animal?: string) => void;
  /** The island: its shape, colours and animals. */
  protected g: Geo;
  /** Which island this is; 0 is Kanjereiland. */
  protected isleIndex = 0;
  protected look: Look;
  protected ui = 1;
  protected name: string; // what the characters call the player
  protected ctx: CanvasRenderingContext2D;
  protected probe: CanvasRenderingContext2D;
  protected sand: Path2D;
  protected grass: Path2D;
  protected imgs = new Map<string, HTMLImageElement>();
  protected tufts: [number, number][] = [];
  /** Fish that leap out of the sea now and then, and little waves that come and go. */
  protected fish: Fish[] = [];
  protected wavelets: [number, number, number][] = [];

  protected raf = 0;
  protected last = 0;
  protected time = 0;
  protected vw = 1;
  protected vh = 1;
  protected zoom = 1; // what the view uses now: glides towards baseZoom * ZOOMS[zoomStep]
  protected baseZoom = 1; // fits the screen
  protected zoomStep = zoomSaved();
  protected wheel = 0; // scrolled so far towards the next zoom step
  protected cam = { x: 0, y: 0 };

  protected s: Save;
  protected p: Pose & { x: number; y: number };
  protected shown = 0; // the island's health as it is drawn (eases towards the real value)
  protected keys = new Set<string>();
  protected joy: { id: number; ox: number; oy: number; x: number; y: number; t0: number; moved: boolean } | null = null;
  /** While holding down to walk: the way around what stands in front (see `steer`); an empty `path` means just push on. */
  protected joyWay: { ang: number; at: number; path: [number, number][] } | null = null;
  /**
   * Where the player is walking to after a click or tap, and the corners to pass on the way (see `route`).
   * With `tall` it is a thing (that tall) to use on arrival.
   */
  protected goal: { x: number; y: number; stuck: number; path: [number, number][]; tries: number; tall?: number; wide?: number; zone?: Zone; pic?: { art: string; x: number; y: number; h: number }; person?: { x: number; y: number } } | null = null;
  protected mouse: { x: number; y: number } | null = null; // where the mouse is on the canvas (a finger leaves none)
  protected hover: Inter | null = null; // the thing under the mouse that a click would use
  protected hoverWalk = false; // the mouse is over ground a click would walk to
  protected want: string | null = null; // the thing that was clicked: use it on arrival (see keyOf)
  protected paused = false;
  protected dialog: { who: Speaker; lines: string[]; i: number; then?: () => void; chat?: boolean } | null = null;
  protected toast: { text: string; until: number; good: boolean } | null = null;
  protected finished = false;
  protected near: Inter | null = null;
  /** How long the player has been standing still (walking into something counts as standing). */
  protected restFor = 0;
  protected vel = { x: 0, y: 0 }; // how fast the player moves now (world units per second)
  protected heading = 0; // the way the player goes, as an angle; turns smoothly
  protected rideDist = 0; // how far the player has gone on the bike (turns its wheels and pedals)
  protected rangAt = -9; // when the bike bell was rung last
  /** The thing whose action button is on screen (see keyOf): only offered once the player stops near it,
   *  so walking past trees and houses does not make buttons flash everywhere. */
  protected offered: string | null = null;
  /**
   * Bo's tip that floats above its goal right now (see tip): which one, the page that is up and when
   * it came up (it pops in), how long that page has been in sight, where the goal was when the last
   * page had been read, and where the bubble is on screen (a tap on it turns the page).
   */
  protected tipKey: string | null = null;
  protected tipPage = 0;
  protected tipAt = 0;
  protected tipRead = 0;
  protected tipSeen = 0;
  protected tipSpot: { x: number; y: number } | null = null;
  protected tipBox: { x: number; y: number; w: number; h: number; pages: number } | null = null;
  private hudAt = -1;
  private hudSeen: { x: number; y: number; w: number; h: number }[] = [];
  protected sparks: Spark[] = [];
  protected puffs: Puff[] = [];
  protected puffTimer = 0;
  protected grown = new Map<number, number>(); // planting spot -> moment it was watered
  protected foot = new Map<string, number>(); // picture -> empty part under the drawing (0-1)
  protected flights: Flight[] = [];
  /** Seconds of play until the wind blows in the next piece of litter. */
  protected strayWait = STRAY_WAIT;
  protected toldWind = false;
  /** When each piece of blown-in litter arrived, for its tumble. */
  protected blown = new Map<string, number>();
  protected anim: Anim | null = null;
  protected leverShown = 0; // the lever as it is drawn; it moves smoothly to where it was pulled
  protected catching = 0; // until this moment the thing just picked up is still on its way to the hands
  protected hopAt = -9; // moment of the last little jump
  protected poked = new Map<string, { t0: number; how: Poke['how']; said?: number; spun?: number }>(); // poked thing -> when, and how it wobbles
  protected pokeLine = new Map<string, number>(); // poked thing -> which of its lines comes next
  /** Fruit that fell out of a shaken tree: it drops from `top` onto the ground at (x, y). Not saved. */
  protected fruit: { id: string; tree: string; art: string; x: number; y: number; top: number; t0: number; claimed?: string }[] = [];
  /**
   * Animals on their way to fallen fruit, by animal id: they leave `from` at `t0`, take `go` seconds
   * to reach the fruit at (tx, ty), eat it (`ate`), and walk back home (`back`).
   */
  protected errands = new Map<string, {
    fruit: string; art: string; tx: number; ty: number; from: { x: number; y: number }; t0: number; go: number;
    ate?: number; back?: { from: { x: number; y: number }; t0: number };
  }>();
  /** Where each animal (not the swimmers) is roaming, by animal id. Not saved: they start at home. */
  protected roams = new Map<string, Roam>();
  protected fruitCount = 0;
  protected arrive = new Map<string, number>(); // bin, planting place or windmill -> moment the thrown thing lands
  protected pluses: { x: number; y: number; n: number; t0: number }[] = []; // "+1" floating up after a good deed
  protected rewards: { art: string; text: string; until: number }[] = []; // announcements, one at a time
  protected known = new Set<string>(); // animals whose return was announced (or that were there already)
  protected pathPts: [number, number][] = []; // points along the paths, to keep flowers off them
  protected spotFocus = -1; // the planting place the player worked on last
  protected raised = new Map<number, number>(); // windmill -> moment it started going up
  protected later: { at: number; run: () => void }[] = []; // things that happen a moment from now
  /** A trip by boat: stepping on board and sailing off ('out'), or sailing in and stepping ashore ('in'). */
  protected voyage: { kind: 'out' | 'in'; t0: number; from: { x: number; y: number }; done?: () => void; poof?: 'far' | 'aboard' } | null = null;
  /** Puffs of cloud where somebody just vanished (engine time they started). */
  protected poofs: { x: number; y: number; t0: number }[] = [];
  protected landed: (() => void) | null = null; // what to do once the player stands on the pier
  protected appeared = new Map<string, number>(); // flower/animal -> moment it showed up
  protected saveTimer = 0;
  protected hudJson = '';
  /** The weather now, the one it is fading in from, when it changed, and seconds until it changes again. */
  protected wx: Wx | null = null;
  protected wxPrev: Wx | null = null;
  protected wxAt = -99;
  protected wxWait = 0;
  /** The weather now was chosen by a job, so tapping the badge does not change it. */
  protected wxJob = false;
  protected resizer: ResizeObserver;

  constructor(
    canvas: HTMLCanvasElement, t: Strings, style: Style, onHud: (hud: Hud) => void, onPlace: (place: Place, animal?: string) => void,
    geo: Geo = KANJER,
  ) {
    this.canvas = canvas;
    this.t = t;
    this.g = geo;
    this.sand = blob(geo.sand);
    this.grass = blob(geo.grass);
    this.look = lookOf(style);
    this.name = style.name.trim() || t.world.wardrobe.noName;
    loadDoll().catch(() => undefined); // the painted kid; drawKid stands in until it is there
    this.onHud = onHud;
    // Every screen that opens counts for the Doe-boek (the compost heap, the market, the bee hotel...).
    this.onPlace = (place, animal) => {
      if (place !== 'name' && place !== 'house' && place !== 'boat') this.deed(`place:${place}`);
      onPlace(place, animal);
    };
    this.ctx = canvas.getContext('2d')!;
    this.probe = document.createElement('canvas').getContext('2d')!;
    this.s = loadSave();
    this.p = { x: this.s.x, y: this.s.y, facing: 'down', flip: false, phase: 0, moving: false, time: 0 };
    this.resizer = new ResizeObserver(() => this.resize());

    this.load([
      'tree', 'g-pine', 'g-sprout', 'house', 'kolencentrale', 'smoke', 'g-rainbow', 'leaf', 'winkel', 'poof', PORTRAITS.bo,
      ...M.BINS.map((b) => `bin-${b.id}`),
      ...M.LITTER.map((l) => l.item),
      ...M.FLOWERS.map((f) => f.art),
      ...M.SEEDS.map((f) => f.art),
      ...M.SURPRISE.plants,
      'workshop', 'kit', 'boat-world',
      'schakel-kast', 'schakel-stok', 'schakel-stok-groen',
      'watering-can', 'shovel', 'wrench', 'seeds', 'packet', 'stump', 'crate', 'point',
      ...geo.animals.flatMap((a) => [a.art, onFoot(a.art), ...(a.fly ? FLY_FRAMES[a.art] ?? [] : [])]),
      ...Object.values(FRUIT).flat(),
    ]);

    // Points along the middle of every path (the same curves as they are drawn with).
    for (const path of [...geo.paths, ...(geo.lanes ?? [])]) {
      let from = path[0];
      for (let i = 1; i < path.length; i++) {
        const last = i === path.length - 1;
        const to: [number, number] = last ? path[i] : [(path[i][0] + path[i + 1][0]) / 2, (path[i][1] + path[i + 1][1]) / 2];
        for (let k = 0; k <= 16; k++) {
          const u = k / 16;
          this.pathPts.push(last
            ? [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u]
            : [(1 - u) ** 2 * from[0] + 2 * (1 - u) * u * path[i][0] + u * u * to[0], (1 - u) ** 2 * from[1] + 2 * (1 - u) * u * path[i][1] + u * u * to[1]]);
        }
        from = to;
      }
    }

    // Little grass tufts, always in the same places.
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 520; i++) {
      const x = rnd() * geo.w;
      const y = rnd() * geo.h;
      if (this.probe.isPointInPath(this.grass, x, y) && !this.inPond(x, y, 12)) this.tufts.push([x, y]);
    }
    this.stockSea(rnd);
  }

  /** Puts fish and little waves in the sea around the island: near the beach, but never on it. */
  protected stockSea(rnd: () => number) {
    const geo = this.g;
    const land = (x: number, y: number) => this.probe.isPointInPath(this.sand, x, y);
    const wet = (x: number, y: number, pad: number) =>
      !land(x, y) && !land(x + pad, y) && !land(x - pad, y) && !land(x, y + pad) && !land(x, y - pad);
    const nearShore = (x: number, y: number) => {
      for (let a = 0; a < 8; a++) {
        if (land(x + Math.cos((a * Math.PI) / 4) * 420, y + Math.sin((a * Math.PI) / 4) * 420)) return true;
      }
      return false;
    };
    const pier = geo.pier;
    const byBoat = (x: number, y: number) =>
      Math.hypot(x - geo.boat.x, y - geo.boat.y) < 230 ||
      (x > pier.x - 80 && x < pier.x + pier.w + 80 && y > pier.y - 80 && y < pier.y + pier.h + 80);
    const colours: [string, string][] = [
      ['#ff9f43', '#ff6b5e'], ['#ffd23f', '#ff9f43'], ['#5ec8f2', '#3a7bd5'], ['#ff8fb1', '#e85d8a'], ['#7bd389', '#3aa25e'],
    ];
    for (let tries = 0; tries < 900 && this.fish.length < 12; tries++) {
      const x = -160 + rnd() * (geo.w + 320);
      const y = -160 + rnd() * (geo.h + 320);
      const dir = rnd() < 0.5 ? 1 : -1;
      const span = 90 + rnd() * 70;
      const hops = 1 + Math.floor(rnd() * 3);
      const reach = span * (1.35 * (hops - 1) + 1);
      // The whole way, the swim up to it included, must be open water.
      let open = true;
      for (let q = -0.4; q <= 1.05 && open; q += 0.15) {
        const px = x + dir * reach * q;
        open = wet(px, y, 70) && !land(px, y - 140) && !byBoat(px, y);
      }
      if (!open || !nearShore(x, y)) continue;
      if (this.fish.some((f) => Math.hypot(f.x - x, f.y - y) < 260)) continue;
      const [colour, fin] = colours[this.fish.length % colours.length];
      this.fish.push({
        x, y, dir, span, hops, colour, fin,
        height: 55 + rnd() * 45,
        period: hops * 1.25 + 3 + rnd() * 5,
        off: rnd() * 20,
        size: 1.2 + rnd() * 0.4,
      });
    }
    for (let tries = 0; tries < 700 && this.wavelets.length < 70; tries++) {
      const x = -200 + rnd() * (geo.w + 400);
      const y = -200 + rnd() * (geo.h + 400);
      if (wet(x, y, 50)) this.wavelets.push([x, y, rnd() * 10]);
    }
  }

  /** Little waves, and fish that swim up, leap out of the water and splash back in. More fish as the island heals. */
  protected drawSea(t: number, h: number, inView: (x: number, y: number, pad?: number) => boolean) {
    const ctx = this.ctx;
    ctx.lineCap = 'round';
    ctx.lineWidth = 3.5;
    for (const [x, y, off] of this.wavelets) {
      if (!inView(x, y, 60)) continue;
      // Each wave rises, drifts a little and smooths away again.
      const q = ((t * 0.22 + off) % 1 + 1) % 1;
      const a = Math.sin(q * Math.PI);
      ctx.strokeStyle = `rgba(255,255,255,${a * (0.18 + h * 0.22)})`;
      const dx = q * 18;
      ctx.beginPath();
      ctx.moveTo(x + dx - 20, y);
      ctx.quadraticCurveTo(x + dx - 10, y - 8 * a, x + dx, y);
      ctx.quadraticCurveTo(x + dx + 10, y - 8 * a, x + dx + 20, y);
      ctx.stroke();
    }

    const HOP = 0.85; // seconds in the air
    const GAP = 0.4; // seconds under water between two hops
    const shown = Math.round(this.fish.length * (0.25 + 0.75 * h));
    for (let i = 0; i < shown; i++) {
      const f = this.fish[i];
      if (!inView(f.x, f.y, 320)) continue;
      const u = (t + f.off) % f.period;
      // Swimming up just under the surface: a dark shape and a few bubbles.
      const swim = 1.8;
      if (u > f.period - swim) {
        const q = (u - (f.period - swim)) / swim;
        const sx = f.x - f.dir * (1 - q) * 140;
        ctx.save();
        ctx.translate(sx, f.y + 4);
        ctx.scale(f.dir * f.size, f.size);
        ctx.globalAlpha = Math.sin(q * Math.PI * 0.9) * 0.22;
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.ellipse(0, 0, 20, 7, 0, 0, Math.PI * 2);
        ctx.moveTo(-16, 0);
        ctx.lineTo(-30, -8 + Math.sin(t * 14) * 3);
        ctx.lineTo(-30, 8 + Math.sin(t * 14) * 3);
        ctx.fill();
        ctx.restore();
      }
      for (let j = 0; j < f.hops; j++) {
        const start = j * (HOP + GAP);
        const hx = f.x + f.dir * j * f.span * 1.35;
        const local = u - start;
        // A splash where it leaves the water and one where it dives back in.
        if (local >= 0 && local < 0.8) this.drawSplash(hx, f.y, local / 0.8, h, 0.7);
        if (local >= HOP && local < HOP + 0.9) this.drawSplash(hx + f.dir * f.span, f.y, (local - HOP) / 0.9, h, 1);
        if (local < 0 || local >= HOP) continue;
        const q = local / HOP;
        const px = hx + f.dir * f.span * q;
        const lift = f.height * 4 * q * (1 - q);
        // Its shadow on the water.
        ctx.fillStyle = `rgba(20,50,80,${0.16 * (1 - lift / f.height / 1.6)})`;
        ellipse(ctx, px, f.y + 6, 18 * f.size, 6 * f.size);
        ctx.fill();
        ctx.save();
        ctx.translate(px, f.y - lift);
        ctx.scale(f.dir, 1);
        const angle = Math.atan2(-f.height * 4 * (1 - 2 * q), f.span);
        // Coming out of and going back into the water it is only half there.
        ctx.globalAlpha = Math.min(1, q * 8, (1 - q) * 8);
        drawFish(ctx, 0, 0, angle, f.colour, f.fin, Math.sin(t * 22), f.size);
        ctx.restore();
      }
    }
  }

  protected drawSplash(x: number, y: number, q: number, h: number, big: number) {
    const ctx = this.ctx;
    const fade = 1 - q;
    ctx.lineWidth = 3;
    for (const [delay, grow] of [[0, 34], [0.25, 22]]) {
      const r = q - delay;
      if (r <= 0) continue;
      const rx = (10 + grow * r) * big;
      ctx.strokeStyle = `rgba(255,255,255,${(1 - r) * (0.55 + h * 0.35)})`;
      ellipse(ctx, x, y + 4, rx, rx * 0.36);
      ctx.stroke();
    }
    // Drops thrown up into the air.
    ctx.fillStyle = `rgba(255,255,255,${fade * 0.95})`;
    for (let d = 0; d < 6; d++) {
      const spread = (d - 2.5) / 2.5;
      const dx = spread * 30 * q * big;
      const dy = -(4 * q * (1 - q)) * (26 + (1 - Math.abs(spread)) * 22) * big;
      ellipse(ctx, x + dx, y + dy, 3.6 * (1 - q * 0.5), 3.6 * (1 - q * 0.5));
      ctx.fill();
    }
  }

  /** The islanders who stand somewhere and may stroll around it (Oma stands in her shop). */
  protected people(): { id: string; x: number; y: number }[] {
    return M.NPCS.filter((n) => n.id !== 'oma');
  }

  private oma: { x: number; y: number } | null = null;
  /** Where Oma stands: behind her counter, a little behind the front of the stall. */
  protected omaSpot() {
    this.oma ??= { x: this.g.shop.x, y: this.g.shop.y - 8 };
    return this.oma;
  }

  /** Islanders stroll a few steps around their spot, and Oma walks to and fro behind her counter. */
  protected stroll(dt: number) {
    for (const n of this.people()) {
      roam(n, dt, this.p, {
        radius: 45,
        speed: 24,
        ok: (x, y) => {
          if (!this.walkable(x, y)) return false;
          // Not into anything else (their own circle in the list stands where they are now).
          return !this.solids().some((c) => !(c.x === n.x && c.y === n.y - 4) && Math.hypot(x - c.x, y - c.y) < c.r + 16);
        },
      });
    }
    roam(this.omaSpot(), dt, this.p, { radius: 24, speed: 16, line: true, ok: () => true });
  }

  /**
   * Oma Tine's shop: the painted stall, Oma behind the counter (only what shows between the counter
   * and the awning) and the word on its sign. Measured on its picture `winkel` (480 across).
   */
  protected drawShop(x: number, y: number, t: number) {
    const ctx = this.ctx;
    const look = M.SHOPS[this.isleIndex]?.look ?? M.STALL;
    const img = this.imgs.get(look.art);
    if (!img?.naturalWidth) {
      drawStall(ctx, x, y, this.t.world.actions.shop);
      return;
    }
    const H = 200; // the stall's height in the world
    const u = H / 480; // world units per pixel of the picture
    const top = y - look.base * u; // the picture's top
    ctx.fillStyle = 'rgba(20,40,60,.18)';
    ellipse(ctx, x, y + 2, 96, 13);
    ctx.fill();
    // Oma first, clipped to the opening, and the stall over her: the counter (and what lies on it)
    // hides her legs, and icicles hang in front of her.
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 200 * u, top + look.open * u, 400 * u, (look.counter - look.open) * u);
    ctx.clip();
    const oma = this.omaSpot();
    drawPerson(ctx, oma.x, oma.y, LOOKS[look.oma ?? 'oma'], poseOf(oma, t));
    ctx.restore();
    ctx.drawImage(img, x - 240 * u, top, 480 * u, 480 * u);
    // The word on the empty sign board.
    ctx.font = "600 22px 'Fredoka Variable', sans-serif";
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.t.world.actions.shop, x, top + look.sign * u);
  }

  /**
   * A big switch (by the factory, and the switches of the island jobs): a yellow box with a handle in its slot.
   * `pulled` goes from 0 (leaning left, on) to 1 (leaning right, off); all the way over, its knob turns green.
   * The slot and the length of the handle are the same as in scripts/art/switch.mjs, which makes its icon.
   */
  protected drawSwitch(x: number, y: number, pulled: number, h = 44) {
    const ctx = this.ctx;
    const stick = this.imgs.get(pulled >= 0.999 ? 'schakel-stok-groen' : 'schakel-stok');
    this.sprite('schakel-kast', x, y, h);
    if (!stick?.naturalWidth) return;
    const sh = h * 1.25;
    const sw = (sh * stick.naturalWidth) / stick.naturalHeight;
    ctx.save();
    ctx.translate(x, y - h * (1 - 0.17));
    ctx.rotate(-0.56 + pulled * 1.12);
    ctx.drawImage(stick, -sw / 2, -sh + sw * 0.1, sw, sh);
    ctx.restore();
  }

  /** Fetches pictures so they can be drawn. */
  protected load(ids: string[]) {
    for (const id of new Set(ids)) {
      if (this.imgs.has(id)) continue;
      const img = new Image();
      img.onload = () => this.foot.set(id, emptyBelow(img));
      img.src = artUrl(id);
      this.imgs.set(id, img);
    }
  }

  // ---------- public controls ----------

  start() {
    this.shown = this.health();
    // Fruit only makes sense where an animal you know eats it: anywhere else it goes back in your pocket.
    const food = this.carriedFood();
    if (food && !this.eaters(food, true).length) this.s.carry = null;
    // Animals that are already back when the game opens need no announcement.
    this.g.animals.forEach((a) => this.reached(a.at) && this.known.add(a.id));
    const c = this.canvas;
    this.resizer.observe(c);
    this.resize();
    c.addEventListener('pointerdown', this.onDown);
    c.addEventListener('pointermove', this.onMove);
    c.addEventListener('pointerup', this.onUp);
    c.addEventListener('pointercancel', this.onUp);
    c.addEventListener('pointerleave', this.onLeave);
    c.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  stop() {
    const c = this.canvas;
    cancelAnimationFrame(this.raf);
    this.resizer.disconnect();
    c.removeEventListener('pointerdown', this.onDown);
    c.removeEventListener('pointermove', this.onMove);
    c.removeEventListener('pointerup', this.onUp);
    c.removeEventListener('pointercancel', this.onUp);
    c.removeEventListener('pointerleave', this.onLeave);
    c.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.save();
  }

  /** Leaves the title screen. */
  begin() {
    play('tap');
    if (!this.s.started) {
      this.s.started = true;
      // Only the welcome is a conversation; what to do first floats above the litter itself (see tip).
      this.say('bo', bubbles(halves(this.t.world.intro)));
    }
    this.s.started = true;
    this.save();
  }

  /** Tring tring! The bell of the bike, just for fun. */
  ring() {
    if (!this.riding() || this.riding() === 'swim' || this.time < this.rangAt + 0.5) return;
    this.rangAt = this.time;
    play('bell');
    this.deed('bell');
  }

  /** Next line of the conversation. */
  advance() {
    const d = this.dialog;
    if (!d) return;
    if (d.i + 1 < d.lines.length) {
      d.i += 1;
      this.babble(d.who);
      return;
    }
    play('tap');
    this.dialog = null;
    d.then?.();
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    if (paused) this.releaseInput();
  }

  closeFinish() {
    this.finished = false;
  }

  /** Saves right away instead of at the next autosave (before the page is reloaded). */
  saveNow() {
    this.save();
  }

  reset() {
    this.s = freshSave();
    forgetHalfway();
    forgetSeen();
    this.p.x = this.s.x;
    this.p.y = this.s.y;
    this.dialog = null;
    this.finished = false;
    this.grown.clear();
    this.appeared.clear();
    this.spotFocus = -1;
    this.raised.clear();
    this.later = [];
    this.flights = [];
    this.anim = null;
    this.arrive.clear();
    this.pluses = [];
    this.rewards = [];
    this.known.clear();
    this.shown = 0;
    this.save();
  }

  /** How much the buttons and texts on top of the game are enlarged on a big screen. */
  setUi(scale: number) {
    this.ui = scale;
  }

  /** The player chose other clothes. */
  setStyle(style: Style) {
    this.look = lookOf(dressFor(style, M.COLD.has(this.isleIndex)));
    this.name = style.name.trim() || this.t.world.wardrobe.noName;
  }

  /**
   * Remembers that the player did something for the Doe-boek (see doeboek.ts), the first time only.
   * `shop`: it counts for the shop page instead of for this island.
   */
  deed(what: string, shop = false) {
    const s = this.s;
    const key = `${shop ? 0 : this.isleIndex}:${what}`;
    s.deeds ??= [];
    if (s.deeds.includes(key)) return;
    s.deeds.push(key);
    this.save();
  }

  /** The Doe-boek was opened: what is in it now is not new anymore. */
  bookOpened() {
    this.s.bookSeen = this.s.deeds?.length ?? 0;
    this.save();
  }

  /** Buys a bag of flower seeds: it goes straight into the player's hands. */
  buySeed(art: string): 'ok' | 'hands' | 'poor' {
    const s = this.s;
    const seed = M.SEEDS.find((one) => one.art === art);
    const price = seed?.price ?? 0;
    if (s.carry) return 'hands';
    if (!seed || s.points < price || !seedOpen(seed, this.islesNow()) || !M.sellsHere(this.isleIndex, art)) return 'poor';
    s.points -= price;
    this.pickUp({ kind: 'seed', art }, this.g.shop.x, this.g.shop.y - 50);
    this.deed('seed', true);
    this.save();
    return 'ok';
  }

  /**
   * Buys a surprise package and opens it. Mostly a special plant comes out, and one you
   * have not had yet comes first; now and then it is a piece of clothing.
   */
  buySurprise(): Prize | 'hands' | 'poor' {
    const s = this.s;
    if (s.carry) return 'hands';
    if (M.SHOPS[this.isleIndex]?.surprise === false) return 'poor';
    const price = this.surprisePrice();
    if (s.points < price) return 'poor';
    s.points -= price;
    const any = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
    const clothes = Object.keys(PRICES).filter((id) => PRICES[id] <= M.SURPRISE.clothesUpTo && !s.owned.includes(id) && this.sells(CLOTHES_ISLE[id]));
    const fresh = M.SURPRISE.plants.filter((art) => !s.found.includes(art));
    let prize: Prize;
    if (clothes.length > 0 && Math.random() < 0.25) {
      prize = { kind: 'clothes', id: any(clothes) };
      s.owned.push(prize.id);
    } else {
      prize = { kind: 'plant', art: any(fresh.length > 0 ? fresh : M.SURPRISE.plants) };
      if (!s.found.includes(prize.art)) s.found.push(prize.art);
      // It is the player's right away; it hops into their hands once the shop has shown it.
      s.carry = { kind: 'seed', art: prize.art };
    }
    this.deed('surprise', true);
    this.save();
    return prize;
  }

  /** The shop has shown the surprise: now the plant hops into the player's hands. */
  takeSurprise() {
    const item = this.s.carry;
    if (item?.kind === 'seed') this.pickUp(item, this.g.shop.x, this.g.shop.y - 50);
  }

  /** Gives an animal the name the player made up; an empty name takes it away again. */
  nameAnimal(id: string, name: string) {
    const s = this.s;
    const clean = name.trim().replace(/\s+/g, ' ').slice(0, PET_NAME_MAX);
    if (clean === (s.names[id] ?? '')) return;
    if (!clean) {
      delete s.names[id];
    } else {
      s.names[id] = clean;
      this.deed('name');
      play('good');
      const index = this.g.animals.findIndex((a) => a.id === id);
      if (index >= 0) {
        const pos = this.animalAt(this.g.animals[index], index);
        this.call(this.g.animals[index].art, pos.x, pos.y, 900, { at: 0.25 });
        this.burst(pos.x, pos.y - pos.lift - 20, 12, '#ffd23f');
      }
      this.note(fmt(this.t.world.pets.named, { pet: clean }));
    }
    this.save();
  }

  /** Buys a piece of clothing; the wardrobe then lets the player wear it. */
  buyClothes(id: string): boolean {
    const s = this.s;
    const price = PRICES[id] ?? 0;
    if (s.owned.includes(id) || s.points < price || !this.sells(CLOTHES_ISLE[id])) return false;
    const part = partOf(id);
    if (!M.sellsHere(this.isleIndex, id, part === 'hair' || part === 'shirt' || part === 'pants')) return false;
    s.points -= price;
    s.owned.push(id);
    play('till');
    play('win', { at: 0.3 });
    this.deed('clothes', true);
    this.save();
    return true;
  }

  /**
   * For testing: jumps ahead so nobody has to replay everything. `to` is the job to land on
   * (everything before it is finished), 'points' gives ten climate points.
   */
  debug(to: QuestId | 'points') {
    const s = this.s;
    if (to === 'points') {
      s.points += 10;
      this.save();
      return;
    }
    const order: QuestId[] = ['litter', 'trees', 'wind', 'factory', 'done'];
    const upTo = order.indexOf(to);
    const fresh = freshSave();
    s.started = true;
    s.toldPoints = true;
    s.told = undefined;
    s.carry = null;
    s.picked = upTo > 0 ? M.LITTER.map((l) => l.id) : fresh.picked;
    s.sorted = [...s.picked];
    s.strays = [];
    s.tools = upTo > 1;
    s.spots = upTo > 1 ? s.spots.map(() => WATERED) : fresh.spots;
    s.mills = upTo > 2 ? s.mills.map(() => 1) : fresh.mills;
    s.lever = upTo > 3 ? PULLS : 0;
    s.factoryOff = upTo > 3;
    this.dialog = null;
    this.finished = false;
    this.anim = null;
    this.flights = [];
    this.later = [];
    this.grown.clear();
    this.raised.clear();
    this.arrive.clear();
    this.spotFocus = -1;
    // Show the island as healthy as it now is, without a parade of animal announcements.
    this.shown = this.health();
    this.rewards = [];
    this.known.clear();
    this.g.animals.forEach((animal) => this.reached(animal.at) && this.known.add(animal.id));
    this.save();
  }

  /** The player hops into the boat and it sails away; `done` runs when it is out of sight. */
  depart(done: () => void) {
    this.releaseInput();
    this.dialog = null;
    const { x, y } = this.g.boat;
    const far = Math.hypot(this.p.x - (x + BOAT_SEAT.x), this.p.y - (y + BOAT_SEAT.y)) > POOF_FAR;
    this.voyage = { kind: 'out', t0: this.time, from: { x: this.p.x, y: this.p.y }, done, poof: far ? 'far' : undefined };
    // Far from the boat you do not walk over: you vanish in a puff and poof up on board.
    if (far) this.poofs.push({ x: this.p.x, y: this.p.y, t0: this.time });
    this.hopAt = this.time;
    play(far ? 'poof' : 'jump');
    // The boat casts off with a blast of its horn.
    play('horn', { at: (far ? POOF_HOP : HOP) + 0.1, vol: 0.8 });
  }

  /** The game opens with the boat sailing in, the player on board. */
  sailIn() {
    this.voyage = { kind: 'in', t0: this.time, from: { x: this.p.x, y: this.p.y } };
  }

  /** Runs `then` once the player stands on the island: at once, or after the boat has come in. */
  protected onceAshore(then: () => void) {
    if (this.voyage?.kind === 'in') this.landed = then;
    else then();
  }

  /** Sails to another island. The screen code then starts the game for that island. */
  travel(to: number) {
    // What you hold stays on this island: it waits by the pier.
    const item = this.s.carry;
    if (item && !this.release(0, 0, false)) {
      const pier = this.g.pier;
      this.layDown(item, pier.x + pier.w / 2 + (Math.random() - 0.5) * 30, pier.y - 14);
    }
    this.s.carry = null;
    this.s.at = to;
    this.save();
  }

  /** The surprise package costs a bit more with every island the boat may sail to. */
  protected surprisePrice(): number {
    return M.surprisePrice(this.islesNow().reduce((last, isle, i) => (isle.open ? i : last), 0));
  }

  /** Does the shop sell things from this island yet? It does once the boat may sail there. */
  protected sells(isle = 0): boolean {
    return isle === 0 || this.islesNow()[isle]?.open === true;
  }

  /** How every island is doing, and whether the boat may go there yet. */
  protected islesNow(): Hud['isles'] {
    const health = [kanjerHealth(this.s), ...ISLE_HEALTH.map((of) => of(this.s))];
    const done = [kanjerJobs(this.s), ...ISLE_JOBS.map((of) => of(this.s))];
    // An island opens when the one before it is healthy.
    const all = '__open' in this.s.isles; // switched on from the testing screen
    return health.map((h, i) => ({ health: Math.round(h), open: all || i === 0 || health[i - 1] >= 100, done: done[i] }));
  }

  /** For testing: every island may be visited at once. */
  debugOpenAll() {
    this.s.isles.__open = { seen: true, x: 0, y: 0, jobs: [], picked: [], tools: [] };
    this.save();
  }

  /** Which puzzle the workshop shows: one for every windmill, each a bit harder. */
  workshopLevel(): number {
    return this.millsDone();
  }

  /** Island: the buildings you can go into for a learning game. Their key is also the key of their wobble. */
  protected roomSpots(): RoomSpot[] {
    return M.HOUSES.map(([x, y], i) => ({ key: `house:${i}`, x, y, h: 150, r: 62, art: 'house', room: M.HOUSE_ROOMS[i] }));
  }

  /** Island: where the plays of a building are kept in the save; unique over all islands. */
  protected roomSave(key: string): string {
    return key;
  }

  /** How often the game in a building was played to the end. */
  roomPlays(key: string): number {
    const kept = this.s.rooms[this.roomSave(key)];
    if (kept !== undefined) return kept;
    // Saves from before `rooms` kept the houses of Kanjereiland in a list.
    const old = this.isleIndex === 0 && /^house:(\d+)$/.exec(key);
    return old ? (this.s.houses[Number(old[1])] ?? 0) : 0;
  }

  /** The building behind a key, with how often its game was played: what the room screen needs. */
  roomOf(key: string): { room: Room; plays: number } | null {
    const spot = this.roomSpots().find((r) => r.key === key);
    return spot ? { room: spot.room, plays: this.roomPlays(key) } : null;
  }

  /** The game inside a building was played to the end: points (more the first time), and the building is happy. */
  houseDone(key: string) {
    const spot = this.roomSpots().find((r) => r.key === key);
    if (!spot) return;
    const s = this.s;
    const first = !this.roomPlays(key);
    s.rooms[this.roomSave(key)] = this.roomPlays(key) + 1;
    this.poked.set(key, { t0: this.time, how: 'bounce' });
    play('door-shut');
    play('good', { at: 0.15 });
    this.burst(spot.x, spot.y - spot.h * 0.7, 12, '#ffd23f');
    this.earn(first ? M.POINTS.house : M.POINTS.houseAgain, spot.x, spot.y - spot.h - 20);
    this.note(roomText(this.t.world.houses, spot.room).thanks);
    this.save();
  }

  /** The puzzle is solved: the player walks out with a windmill kit in their hands. */

  takeKit() {
    if (this.s.carry) return;
    this.pickUp({ kind: 'kit' }, M.SHED.x, M.SHED.y - 40);
    this.note(this.t.world.hints.gotKit);
    this.save();
  }

  /** The big button: do whatever is possible right here. */
  action() {
    if (this.dialog) return this.advance();
    const a = this.near;
    if (!a || !this.s.started || this.paused) return;
    // Every few pick-ups a sum comes first (see sumGate); solving it picks the thing up after all.
    if (!this.passGate && this.sumGate(a)) return;
    this.beforeAction(a);
    const s = this.s;
    const w = this.t.world;
    const before = this.quest();

    switch (a.kind) {
      case 'pick': {
        if (s.carry) return this.hint(this.handsFull());
        const stray = s.strays.find((l) => l.id === a.id);
        if (stray) {
          s.strays = s.strays.filter((l) => l !== stray);
          this.pickUp({ kind: 'litter', id: stray.id, item: stray.item }, a.x, a.y - 12);
          break;
        }
        s.picked.push(a.id!);
        this.pickUp({ kind: 'litter', id: a.id! }, a.x, a.y - 12);
        break;
      }
      case 'throw': {
        const item = s.carry;
        if (!item || item.kind !== 'litter') return;
        const right = BIN_OF[litterItem(item)]!;
        if (right !== a.bin) {
          return this.hint(fmt(this.t.sorting.wrong, { bin: this.t.sorting.bins[right] }));
        }
        // Blown-in litter only earns points: the island's first clean-up stays as it was.
        if (!item.item) s.sorted.push(item.id);
        this.putDown(`bin-${a.bin}`, a.x, a.y - SIZE.bin + 6, () => {
          this.cheer(a.x, a.y - SIZE.bin + 6);
          this.earn(M.POINTS.litter, a.x, a.y - SIZE.bin - 18);
        });
        this.after(before, !item.item && s.sorted.length === M.LITTER.length ? 'litter' : null);
        break;
      }
      case 'take': {
        if (s.carry) return this.hint(this.handsFull());
        if (!s.spots.some((n) => n === HOLE)) return this.hint(s.tools ? w.hints.needHole : w.hints.needTools);
        this.pickUp({ kind: 'sapling' }, a.x, a.y - 40);
        break;
      }
      case 'dig': {
        if (!s.tools) return this.hint(w.hints.needTools);
        if (s.carry?.kind !== 'shovel') return this.hint(s.carry ? this.handsFull() : w.hints.needShovel);
        s.spots[a.i!] += 1;
        this.spotFocus = a.i!;
        this.face(a.x, a.y);
        this.act('dig', 0.42, { kind: 'shovel' });
        this.burst(a.x, a.y - 8, 7, '#9b6b43');
        if (s.spots[a.i!] >= HOLE) {
          play('good', { at: 0.2 });
          this.note(w.hints.holeDone);
        }
        break;
      }
      case 'plant': {
        if (s.carry?.kind !== 'sapling') return this.hint(w.hints.needSapling);
        s.spots[a.i!] = PLANTED;
        this.spotFocus = a.i!;
        this.putDown(`spot-${a.i}`, a.x, a.y - 14, () => {
          play('thud', { vol: 0.6 });
          play('good', { at: 0.1 });
          this.burst(a.x, a.y - 14, 8, '#5cc46a');
        });
        this.note(w.hints.thirsty);
        break;
      }
      case 'water': {
        if (s.carry?.kind !== 'can' || s.carry.empty) return this.hint(w.hints.needWater);
        s.carry = { kind: 'can', empty: true };
        s.spots[a.i!] = WATERED;
        this.spotFocus = -1;
        // The can tips over and the water pours out; only then the little tree perks up.
        const pouring = POUR;
        this.arrive.set(`spot-${a.i}`, this.time + pouring);
        this.grown.set(a.i!, this.time + pouring);
        this.face(a.x, a.y);
        this.stream = { t0: this.time, tx: a.x, ty: a.y, dur: pouring };
        this.act('pour', pouring, { kind: 'can' }, () => {
          this.stream = null;
          this.cheer(a.x, a.y - 30);
          play('grow', { at: 0.1 });
          this.burst(a.x, a.y - 24, 14, '#3aa0e6');
          this.earn(M.POINTS.tree, a.x, a.y - 60);
          const all = this.treesDone() === M.SPOTS.length;
          if (!all) this.note(w.hints.treeDone);
          this.after(before, all ? 'trees' : null);
          this.save();
        });
        break;
      }
      case 'fill': {
        if (s.carry?.kind !== 'can') return this.hint(s.carry ? this.handsFull() : w.hints.needCan);
        if (!s.carry.empty) return this.hint(w.hints.canFull);
        if (!s.spots.some((n) => n === PLANTED)) return this.hint(w.hints.needPlanted);
        s.carry = { kind: 'can' };
        this.deed('fill');
        this.face(a.x, a.y);
        // The can goes into the pond at the circle, fills up with bubbles, and comes back dripping.
        this.act('dip', DIP, { kind: 'can' }, () => {
          play('good');
          this.note(w.hints.canFull);
        }, M.FILL);
        break;
      }
      case 'enter': {
        if (!this.workshopOpen()) return this.hint(w.workshop.closed);
        if (s.carry?.kind === 'kit') return this.hint(w.workshop.busy);
        if (s.carry) return this.hint(this.handsFull());
        // One kit at a time: the one you put down comes first (or the puzzle would hand out a second).
        if (this.droppedHere().some((d) => d.carry.kind === 'kit')) return this.hint(w.hints.kitLeft);
        play('door');
        this.onPlace('workshop');
        break;
      }
      case 'house': {
        // A quiz needs no free hands: whatever you hold comes along inside.
        this.face(a.x, a.y);
        play('door');
        this.onPlace('house', a.id);
        break;
      }
      case 'build': {
        if (s.carry?.kind !== 'kit') return this.hint(w.hints.needKit);
        const i = a.i!;
        s.mills[i] = 1;
        this.face(a.x, a.y);
        // The crate lands, then the windmill goes up part by part while you tighten the bolts.
        this.putDown(`mill-${i}`, a.x, a.y - 16, () => {
          play('thud');
          this.burst(a.x, a.y - 20, 10, '#ffffff');
          this.act('turn', RISE, { kind: 'wrench' });
        });
        this.raised.set(i, this.time + 0.42);
        this.later.push({
          at: this.time + 0.42 + RISE + 0.2,
          run: () => {
            this.cheer(a.x, a.y - 150);
            // The sails catch the wind.
            play('power-up', { at: 0.2, vol: 0.7 });
            this.earn(M.POINTS.mill, a.x, a.y - 175);
            this.after(before, this.millsDone() === M.MILLS.length ? 'wind' : null);
            this.save();
          },
        });
        break;
      }
      case 'lever': {
        if (this.millsDone() < M.MILLS.length) {
          play('hmm');
          return this.say('bo', w.factoryEarly);
        }
        s.lever += 1;
        this.face(a.x, a.y);
        this.hopAt = this.time;
        play('clunk');
        if (s.lever < PULLS) {
          this.burst(a.x, a.y - 50, 8, '#ffd23f');
          this.note(w.hints.pull);
        } else {
          s.factoryOff = true;
          // The machines wind down, and then it is quiet.
          play('power-down', { at: 0.1 });
          this.cheer(M.FACTORY.x, M.FACTORY.y - 150);
          this.earn(M.POINTS.factory, a.x, a.y - 110);
          this.after(before, 'factory');
        }
        break;
      }
      case 'talk': {
        this.deed('talk');
        const lines = w.npc[a.npc!];
        const h = this.health();
        if (a.npc === 'sam' && !s.tools) {
          // Sam looks after the forest: he hands you his shovel. The watering can waits at the pond.
          this.say('sam', w.npc.sam.tools, () => {
            s.tools = true;
            // Full hands: he puts it down next to you instead.
            if (s.carry) {
              const at = this.layDown({ kind: 'shovel' }, this.p.x + 30, this.p.y + 8);
              this.note(w.hints.gotTools);
              this.burst(at.x, at.y - 6, 8, '#ffd23f');
              this.save();
              return;
            }
            s.carry = { kind: 'shovel' };
            play('good');
            play('clank', { at: 0.4 });
            this.burst(a.x, a.y - 60, 12, '#ffd23f');
            const from = { x: a.x, y: a.y - 34 };
            this.flights.push({ t0: this.time, dur: 0.45, from, to: () => this.hands(), item: { kind: 'shovel' } });
            this.catching = this.time + 0.8;
            this.hopAt = this.time + 0.35;
            this.note(w.hints.gotTools);
            this.save();
          });
          break;
        }
        this.gossip(a.npc!, h < 35 ? lines.sick : h < 100 ? lines.mid : lines.well);
        break;
      }
      case 'greet': {
        s.animals.push(a.animal!);
        this.cheer(a.x, a.y - 40);
        this.call(this.g.animals.find((one) => one.id === a.animal)?.art ?? '', a.x, a.y, 900, { at: 0.25 });
        this.earn(M.POINTS.animal, a.x, a.y - 70);
        // Bo tells about the animal, and then the player may make up a name for it.
        this.say('bo', [this.animalInfo(a.animal!).line], () => this.onPlace('name', a.animal));
        break;
      }
      case 'sow': {
        const seed = s.carry;
        if (seed?.kind !== 'seed') return;
        if (!this.freeGround(a.x, a.y)) return this.hint(w.hints.sowBad);
        // Seeds from the shop start in the earth and come up by themselves; a moved flower goes in whole.
        const gift = { art: seed.art, x: Math.round(a.x), y: Math.round(a.y), isle: this.isleIndex, ...(seed.dug ? {} : { grow: 0 }) };
        s.gifts.push(gift);
        const key = giftKey(gift);
        this.appeared.set(key, this.time + 0.42);
        this.putDown(key, a.x, a.y - 10, () => {
          this.cheer(a.x, a.y - 30);
          play('grow', { at: 0.15 });
          this.burst(a.x, a.y - 16, 10, '#5cc46a');
        });
        // Seeds: you will see what comes up. A moved flower is already there to see.
        if (!seed.dug) this.note(w.hints.sown);
        break;
      }
      case 'grab': {
        if (s.carry) return this.hint(this.handsFull());
        const d = s.dropped?.[a.i!];
        if (!d) return;
        s.dropped!.splice(a.i!, 1);
        this.appeared.delete(dropKey(d));
        this.face(d.x, d.y);
        this.pickUp(d.carry, d.x, d.y - 12);
        break;
      }
      case 'lift': {
        // A planted flower comes out of the ground, ready to go somewhere else.
        if (s.carry) return this.hint(this.handsFull());
        const wild = a.id === 'wild';
        const gift = wild ? M.FLOWERS[a.i!] : s.gifts[a.i!];
        if (!gift) return;
        if (wild) s.wild.push(a.i!);
        else {
          this.appeared.delete(giftKey(s.gifts[a.i!]));
          s.gifts.splice(a.i!, 1);
        }
        this.face(gift.x, gift.y);
        this.burst(gift.x, gift.y - 6, 7, '#9b6b43');
        this.pickUp({ kind: 'seed', art: gift.art, dug: true }, gift.x, gift.y - 20);
        break;
      }
      case 'shop':
      case 'boat':
        play('tap');
        this.onPlace(a.kind);
        break;
      case 'isle':
        this.isleAct(a);
        break;
      case 'poke': {
        const p = a.poke!;
        if (p.open) {
          this.face(p.x, p.y);
          play(this.openSound(p));
          this.onPlace(p.open);
          return;
        }
        if (p.verb === 'hold' && p.animal && !s.carry) return this.holdPet(p);
        // Every press shakes it again; what it says and the chance of fruit come at most once per POKE_REST,
        // so pressing fast neither makes the message flicker nor rains fruit.
        const last = this.poked.get(p.key);
        const fresh = last?.said === undefined || this.time - last.said >= POKE_REST;
        this.face(p.x, p.y);
        this.poked.set(p.key, { t0: this.time, how: p.how, said: fresh ? this.time : last!.said, spun: p.how === 'spin' ? this.wob(p.key).spin : undefined });
        this.pokeSound(p);
        this.burst(p.x, p.y - Math.min(p.tall * 0.6, 90), fresh ? (p.how === 'hop' ? 10 : 7) : 4, p.colour ?? '#ffffff');
        if (fresh) {
          this.note(this.pokeSay(p));
          this.shakeFruit(p);
        }
        // For the Doe-boek: what kind of thing it was, and what you did with it.
        this.deed(`poke:${p.key.split(':')[0]}`);
        this.deed(`art:${p.art}`);
        if (p.verb === 'shake' && p.how === 'shake' && !p.key.startsWith('animal')) this.deed('shake');
        if (p.animal) this.deed('pet');
        return;
      }
      case 'feed': {
        const food = this.carriedFood();
        const pal = this.friends().find((f) => f.id === a.animal);
        if (!food || !pal) return;
        const t = this.t.world.poke.food;
        const vars = { animal: this.petName(pal.id), fruit: t.names[food] ?? '' };
        this.face(pal.x, pal.y);
        if (!FOOD[pal.art]?.includes(food)) {
          // Not every animal eats everything: it shakes its head, and you hear who would like it.
          this.poked.set(`animal:${pal.id}`, { t0: this.time, how: 'shake' });
          play('hmm');
          const other = this.eaters(food).sort((x, y) => dist(this.p.x, this.p.y, x.x, x.y) - dist(this.p.x, this.p.y, y.x, y.y))[0];
          // Wrong food: a red message (hint() would play the 'hmm' a second time).
          const text = other ? fmt(t.tryOther, { ...vars, other: this.petName(other.id) }) : fmt(t.no, vars);
          this.toast = { text, until: this.time + this.readTime(text), good: false };
          return;
        }
        const item = s.carry!;
        s.carry = null;
        this.hopAt = this.time;
        play('throw');
        const where = () => this.friends().find((f) => f.id === pal.id) ?? pal;
        // The fruit flies over; the animal catches it with a happy jump.
        this.flights.push({
          t0: this.time, dur: 0.45, from: this.hands(), item,
          to: () => ({ x: where().x, y: where().y - 20 }),
          done: () => {
            const now = where();
            this.poked.set(`animal:${pal.id}`, { t0: this.time, how: 'hop' });
            play('munch');
            if (!voice(pal.art, { at: 0.4 })) play('good', { at: 0.4 });
            this.burst(now.x, now.y - 30, 12, '#ff6b8a');
            this.burst(now.x, now.y - 30, 6, '#ffd23f');
            const lines = [...t.thanks, ...(t.special[pal.art] ?? [])];
            this.note(fmt(lines[Math.floor(Math.random() * lines.length)], vars));
          },
        });
        this.deed('feed');
        this.save();
        return;
      }
      case 'fruit': {
        const f = this.fruit.find((n) => n.id === a.id);
        if (!f) return;
        this.deed('fruit');
        if (this.eaters(f.art).length) {
          // An animal you know likes this: it is something to bring over.
          if (s.carry) return this.hint(this.handsFull());
          this.fruit = this.fruit.filter((n) => n !== f);
          this.pickUp({ kind: 'thing', art: f.art, tag: FOOD_TAG }, f.x, f.y - 10);
          this.note(this.bringLine(f.art));
          return;
        }
        this.fruit = this.fruit.filter((n) => n !== f);
        this.face(f.x, f.y);
        this.hopAt = this.time;
        play('munch');
        play('good', { at: 0.35 });
        this.burst(f.x, f.y - 14, 9, '#ffd23f');
        const lines = this.t.world.poke.fruit[f.art] ?? this.t.world.poke.other;
        this.note(lines[Math.floor(Math.random() * lines.length)]);
        return;
      }
    }
    this.save();
  }

  /** Island: something of a later island was pressed. Kanjereiland has none of those. */
  protected isleAct(_a: Inter) {
    // nothing here
  }

  /** Island: what an animal is called, what Bo says about it, and ideas for a name. */
  protected animalInfo(id: string): { name: string; line: string; ideas: readonly string[]; pet?: readonly string[] } {
    return this.t.world.animals[id as M.AnimalId];
  }

  /** Island: who is talking, by name and picture. */
  protected speaker(who: Speaker): { name: string; face: string } {
    if (who === 'bo') return { name: 'Bo', face: PORTRAITS.bo };
    // People are drawn in the game, so their picture is drawn from how they look too.
    return { name: this.t.world.npc[who as M.NpcId]?.name ?? who, face: portrait(who) };
  }

  // ---------- game rules ----------

  /** Island: how healthy it is, 0-100. */
  protected health(): number {
    return kanjerHealth(this.s);
  }

  protected millsDone(): number {
    return this.s.mills.filter((m) => m >= 1).length;
  }

  protected treesDone(): number {
    return this.s.spots.filter((n) => n >= WATERED).length;
  }

  protected nearest<T extends { x: number; y: number }>(points: T[]): T | null {
    const { x, y } = this.p;
    return points.reduce<T | null>((best, pt) => (!best || dist(x, y, pt.x, pt.y) < dist(x, y, best.x, best.y) ? pt : best), null);
  }

  /** The planting place to finish first: the one you were busy with, else the nearest. */
  protected spotToDo(): number {
    const s = this.s;
    if (this.spotFocus >= 0 && s.spots[this.spotFocus] < WATERED) return this.spotFocus;
    // Finish the tree that is furthest along first: water before planting, planting before digging.
    const open = M.SPOTS.map(([x, y], i) => ({ x, y, i })).filter((p) => s.spots[p.i] < WATERED);
    const most = Math.max(...open.map((p) => s.spots[p.i]));
    return this.nearest(open.filter((p) => s.spots[p.i] === most))?.i ?? -1;
  }

  /** The nearest building place on the hill that has no windmill yet, or -1. */
  protected millToDo(): number {
    const open = M.MILLS.map(([x, y], i) => ({ x, y, i })).filter((p) => this.s.mills[p.i] < 1);
    return this.nearest(open)?.i ?? -1;
  }

  /** The workshop opens once the forest is planted. */
  protected workshopOpen(): boolean {
    const q = this.quest();
    return q === 'wind' || q === 'factory' || q === 'done';
  }

  /** Holding the empty can while a little tree waits for water: the circle in the pond shows where to fill it. */
  protected fillNow(): boolean {
    const c = this.s.carry;
    return c?.kind === 'can' && !!c.empty && this.s.spots.some((n) => n === PLANTED);
  }

  /**
   * Kanjereiland only, once the first clean-up is done: now and then the wind blows a new
   * piece of litter onto the grass, so there is always something to tidy up again.
   */
  protected gust(dt: number) {
    const s = this.s;
    if (this.isleIndex !== 0 || this.quest() === 'litter' || s.strays.length >= STRAYS_MAX) return;
    this.strayWait -= dt;
    if (this.strayWait > 0) return;
    this.strayWait = STRAY_WAIT + Math.random() * STRAY_SPREAD;
    // A place where litter lay at the start (those are known to be free), shifted a little.
    for (let tries = 0; tries < 12; tries++) {
      const from = M.LITTER[Math.floor(Math.random() * M.LITTER.length)];
      const x = Math.round(from.x + (Math.random() - 0.5) * 60);
      const y = Math.round(from.y + (Math.random() - 0.5) * 40);
      const crowded =
        !this.walkable(x, y) ||
        dist(x, y, this.p.x, this.p.y) < 110 ||
        s.strays.some((l) => dist(x, y, l.x, l.y) < 120) ||
        s.gifts.some((g) => (g.isle ?? 0) === 0 && dist(x, y, g.x, g.y) < 44);
      if (crowded) continue;
      const kind = M.LITTER[Math.floor(Math.random() * M.LITTER.length)].item;
      s.strayNo += 1;
      const stray = { id: `stray-${s.strayNo}`, item: kind, x, y };
      s.strays.push(stray);
      this.blown.set(stray.id, this.time);
      this.sfx('whoosh', x, y, 900);
      this.sfx('rustle', x, y, 900, { at: 0.5 });
      // Said once: after that the tumbling litter and its sound tell it well enough.
      if (!this.toldWind && (!this.toast || this.toast.until < this.time)) {
        this.toldWind = true;
        this.note(this.t.world.hints.newLitter);
      }
      this.save();
      return;
    }
  }

  /** How far a blown-in piece of litter is in its tumble (0-1), or null when it lies still. */
  protected tumbling(l: { id: string }): number | null {
    const t0 = this.blown.get(l.id);
    if (t0 === undefined) return null;
    const u = (this.time - t0) / STRAY_TUMBLE;
    return u < 1 ? Math.max(0, u) : null;
  }

  protected quest(): QuestId {
    const s = this.s;
    if (s.sorted.length < M.LITTER.length) return 'litter';
    if (this.treesDone() < M.SPOTS.length) return 'trees';
    if (this.millsDone() < M.MILLS.length) return 'wind';
    if (!s.factoryOff) return 'factory';
    return 'done';
  }

  /**
   * After a good deed: Bo reacts when a task is finished. What comes next he does not tell here:
   * that floats above its goal once this talk is over (see tip).
   */
  protected after(before: QuestId, completed: Exclude<QuestId, 'done'> | null) {
    const now = this.quest();
    const w = this.t.world;
    const groups: (readonly string[])[] = completed ? [w.questDone[completed]] : [];
    if (completed) {
      this.clearAir();
      if (now !== 'done') groups.push([w.isle.clearer]);
    }
    const lines = bubbles(groups);
    if (lines.length === 0) return;
    play('win');
    const allDone = now === 'done' && before !== 'done';
    this.say('bo', lines, allDone ? () => (this.finished = true) : undefined);
  }

  protected say(who: Speaker, lines: readonly string[], then?: () => void) {
    // Everyone on the island knows the player's name.
    this.dialog = { who, lines: lines.map((line) => fmt(line, { name: this.name })), i: 0, then };
    this.babble(who);
    this.releaseInput();
  }

  /** Small talk: nothing you need to know, so walking away simply ends it. */
  protected chat(who: Speaker, lines: readonly string[]) {
    this.say(who, lines);
    this.dialog!.chat = true;
  }

  /** What each person said last, so a random chat line is never the same twice in a row. */
  private lastSaid = new Map<Speaker, string>();

  /** The little conversations from the big pool that were had last, so they do not come back soon. */
  private recentTalk: string[][] = [];

  /**
   * Something friendly from the big pool (nl-chatter.ts): a hello, a joke, a tip or a compliment, and
   * things that only children, grown-ups or grandparents say. Never one of the last dozen.
   */
  protected banter(kind: 'kid' | 'adult' | 'old' | 'any', sick: boolean): string[] {
    const c = this.t.world.chatter;
    const pool = [...c.hello, ...c.jokes, ...c.jokes, ...c.tips, ...c.kind, ...(kind === 'any' ? [] : c[kind]), ...(kind === 'any' ? [] : c[kind]), ...(sick ? c.sick : [])];
    const fresh = pool.filter((t) => !this.recentTalk.includes(t));
    const talk = fresh[Math.floor(Math.random() * fresh.length)] ?? pool[0];
    this.recentTalk = [...this.recentTalk, talk].slice(-12);
    return talk;
  }

  /** Small talk picked at random from what someone might say right now. Now and then a joke or a tip from the big pool. */
  protected gossip(who: Speaker, pool: readonly string[]) {
    if (who !== 'bo' && Math.random() < 0.3) {
      const talk = this.banter('any', false);
      this.lastSaid.set(who, talk[0]);
      return this.chat(who, talk);
    }
    const last = this.lastSaid.get(who);
    const fresh = pool.length > 1 ? pool.filter((l) => l !== last) : pool;
    const line = fresh[Math.floor(Math.random() * fresh.length)];
    this.lastSaid.set(who, line);
    this.chat(who, [line]);
  }

  /** The player wants to walk: small talk stops, anything that matters stays on screen. */
  protected walkAway(): boolean {
    if (!this.dialog) return true;
    if (!this.dialog.chat) return false;
    this.dialog = null;
    return true;
  }

  /** How long a line stays up: long enough for a young reader, about two words a second. */
  protected readTime(text: string): number {
    return Math.min(9, Math.max(2.6, 1.2 + 0.45 * text.trim().split(/\s+/).length));
  }

  protected hint(text: string) {
    play('hmm');
    this.toast = { text, until: this.time + this.readTime(text), good: false };
  }

  /** A short friendly note about what comes next. */
  protected note(text: string) {
    this.toast = { text, until: this.time + this.readTime(text), good: true };
  }

  /** Sown flowers on this island come up by themselves; when one is fully grown it bursts into flower. */
  protected growFlowers(dt: number) {
    this.s.gifts.forEach((g) => {
      if (g.grow === undefined || (g.isle ?? 0) !== this.isleIndex) return;
      const since = this.appeared.get(giftKey(g));
      if (since !== undefined && since > this.time) return; // the seeds are still on their way
      const before = g.grow;
      g.grow = Math.min(1, g.grow + dt / FLOWER_GROW);
      if (before < 0.15 && g.grow >= 0.15) this.burst(g.x, g.y - 6, 5, '#5cc46a');
      if (g.grow >= 1) {
        delete g.grow;
        this.burst(g.x, g.y - plantH(g.art) * 0.6, 10, '#ffd23f');
        play('grow', { at: 0.1 });
      }
    });
  }

  /** Climate points for a good deed, with a "+1" that floats up from where it happened. */
  protected earn(n: number, x: number, y: number) {
    const s = this.s;
    s.points += n;
    this.pluses.push({ x, y, n, t0: this.time });
    play('coin', { at: 0.22 });
    if (!s.toldPoints && !this.dialog) {
      // The very first points: Bo tells what they are for.
      s.toldPoints = true;
      this.say('bo', this.t.world.shop.intro);
    }
    this.save();
  }

  /** What to say when the player's hands are not free. */
  /** Until when the "put down" button wiggles. */
  protected dropNudge = 0;

  protected handsFull(): string {
    const food = this.carriedFood();
    if (food) return this.bringLine(food);
    const h = this.t.world.hints;
    const kind = this.s.carry?.kind;
    this.dropNudge = this.time + 3;
    return kind === 'seed' ? h.sowFirst : kind === 'shovel' ? h.shovelDown : kind === 'can' ? h.canDown : h.handsFull;
  }

  /** May a flower be planted here: on the grass, away from the water, the paths and everything else. */
  protected freeGround(x: number, y: number): boolean {
    if (!this.probe.isPointInPath(this.grass, x, y) || this.inPond(x, y, 16)) return false;
    if (this.pathPts.some(([px, py]) => dist(x, y, px, py) < 38)) return false;
    const taken: [number, number, number][] = [
      ...this.blocked(),
      ...this.s.gifts.filter((g) => (g.isle ?? 0) === this.isleIndex).map((g): [number, number, number] => [g.x, g.y, 30]),
      [this.g.shop.x, this.g.shop.y, 80],
    ];
    return !taken.some(([tx, ty, r]) => dist(x, y, tx, ty) < r);
  }

  /** Island: where no flower may be planted, as circles (x, y, radius). */
  protected blocked(): [number, number, number][] {
    return [
      ...M.SPOTS.map(([sx, sy]): [number, number, number] => [sx, sy, 44]),
      ...M.MILLS.map(([mx, my]): [number, number, number] => [mx, my, 46]),
      ...M.BINS.map((b): [number, number, number] => [b.x, b.y, 50]),
      ...M.HOUSES.map(([hx, hy]): [number, number, number] => [hx, hy - 30, 80]),
      ...M.TREES.map((t): [number, number, number] => [t.x, t.y, 30]),
      [M.NURSERY.x, M.NURSERY.y, 70], [M.SHED.x, M.SHED.y - 40, 110], [M.LEVER.x, M.LEVER.y, 40], [M.FACTORY.x, M.FACTORY.y - 40, 120],
    ];
  }

  /** Turns the player towards the thing they are working on. */
  protected face(x: number, y: number) {
    const p = this.p;
    const dx = x - p.x;
    const dy = y - p.y;
    if (Math.abs(dx) > Math.abs(dy) * 0.8) {
      p.facing = 'side';
      p.flip = dx < 0;
    } else {
      p.facing = dy > 0 ? 'down' : 'up';
    }
  }

  /** Starts a little animation of the player's hands; `done` runs when it is over. */
  protected act(kind: Anim['kind'], dur: number, item: Held, done?: () => void, at?: { x: number; y: number }) {
    // A job that was still going is finished at once, so nothing gets lost.
    this.anim?.done?.();
    this.anim = { kind, t0: this.time, dur, item, done, at, fx: 0 };
    this.hopAt = this.time;
    // A dip somewhere makes its own sounds, when the can reaches the water.
    if (!at) this.actSound(kind, dur, item);
  }

  /** Water pouring from the can, if any. */
  protected stream: Stream | null = null;

  /** Which way the player looks, as a step on the ground. */
  protected facingStep(): [number, number] {
    const p = this.p;
    return p.facing === 'side' ? [p.flip ? -1 : 1, 0.15] : p.facing === 'up' ? [0, -1] : [0, 1];
  }

  /**
   * The can on its way to the water and back while filling it (see DIP): where it is, how far under water
   * (0 → 1 of its height), how it is tipped, and how high above the water.
   */
  protected dipPose(a: Anim): { x: number; y: number; sink: number; rot: number; lift: number } {
    const to = a.at!;
    const q = Math.min(1, Math.max(0, (this.time - a.t0) / a.dur));
    const hands = this.hands();
    const from = { x: hands.x, y: hands.y + 14 };
    const side = to.x < from.x ? -1 : 1;
    const ease = (u: number) => u * u * (3 - 2 * u);
    if (q < DIP_IN) {
      const u = ease(q / DIP_IN);
      return { x: from.x + (to.x - from.x) * u, y: from.y + (to.y - from.y) * u, sink: 0, rot: side * 0.5 * u, lift: Math.sin(Math.PI * u) * 34 };
    }
    if (q < DIP_UP) {
      // In it goes, spout first, and it bobs a little while the water runs in.
      const u = (q - DIP_IN) / (DIP_UP - DIP_IN);
      const sink = Math.min(1, u * 4) * 0.28 + Math.sin(u * Math.PI * 3) * 0.03;
      return { x: to.x, y: to.y, sink, rot: side * (0.5 + Math.sin(u * Math.PI * 2) * 0.08), lift: 0 };
    }
    if (q < DIP_BACK) {
      // Up again, slowly: it is heavy now.
      const u = ease((q - DIP_UP) / (DIP_BACK - DIP_UP));
      return { x: to.x, y: to.y, sink: 0.28 * (1 - Math.min(1, u * 1.6)), rot: side * 0.5 * (1 - u), lift: u * 16 };
    }
    const u = ease((q - DIP_BACK) / (1 - DIP_BACK));
    return { x: to.x + (from.x - to.x) * u, y: to.y + (from.y - to.y) * u, sink: 0, rot: 0, lift: 16 * (1 - u) + Math.sin(Math.PI * u) * 22 };
  }

  /** The can going into the water and out again, with rings, bubbles and drips (see dipPose). */
  protected drawDip(a: Anim) {
    const ctx = this.ctx;
    const to = a.at!;
    const q = (this.time - a.t0) / a.dur;
    const pose = this.dipPose(a);
    const h = this.heldSize({ kind: 'can' }) * 1.5;
    const water = to.y + 2;
    // Rings: where it went in, and where it came out.
    for (const [at, n] of [[DIP_IN, 3], [DIP_UP, 2]] as const) {
      const since = (q - at) * a.dur;
      for (let k = 0; k < n; k++) {
        const r = since - k * 0.18;
        if (r < 0 || r > 0.9) continue;
        const u = r / 0.9;
        ctx.strokeStyle = `rgba(255,255,255,${0.85 * (1 - u)})`;
        ctx.lineWidth = 3 - u * 1.5;
        ellipse(ctx, to.x, water, 14 + u * 40, 5 + u * 15);
        ctx.stroke();
      }
    }
    // The can, cut off at the water line.
    ctx.save();
    ctx.beginPath();
    ctx.rect(pose.x - 120, water - 300, 240, 300);
    ctx.clip();
    this.sprite('watering-can', pose.x, water + pose.sink * h - pose.lift - (q < DIP_IN || q >= DIP_BACK ? water - pose.y : 0), h, { shadow: false, flip: !this.p.flip, rot: pose.rot });
    ctx.restore();
    if (pose.sink > 0.02) {
      // Where the can goes through the water: a bright ring around it.
      ctx.strokeStyle = 'rgba(255,255,255,.9)';
      ctx.lineWidth = 2.5;
      ellipse(ctx, pose.x, water, h * 0.42, h * 0.13);
      ctx.stroke();
      // Bubbles coming up while it fills: blub, blub.
      if (q < DIP_UP) {
        const u = (q - DIP_IN) / (DIP_UP - DIP_IN);
        for (let k = 0; k < 6; k++) {
          const b = (u * 3.2 + k / 6) % 1;
          const bx = pose.x + Math.sin(k * 2.4) * h * 0.3 + Math.sin(b * 9 + k) * 2;
          const by = water - 2 - b * 16;
          ctx.globalAlpha = 1 - b;
          ctx.fillStyle = 'rgba(235,250,255,.9)';
          ctx.strokeStyle = 'rgba(31,51,80,.35)';
          ctx.lineWidth = 1;
          ellipse(ctx, bx, by, 2.2 + (k % 3), 2.2 + (k % 3));
          ctx.fill();
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
    }
  }

  /** Sounds, splashes and drips of a dip, as it gets to each step (see DIP). */
  protected stepDip(a: Anim) {
    const q = (this.time - a.t0) / a.dur;
    const to = a.at!;
    if ((a.fx ?? 0) < 1 && q >= DIP_IN) {
      a.fx = 1;
      play('splash', { vol: 0.8 });
      play('gurgle', { at: 0.15 });
      this.burst(to.x, to.y - 4, 12, '#9edcff');
    }
    if ((a.fx ?? 0) < 2 && q >= DIP_UP) {
      a.fx = 2;
      play('plop', { vol: 0.6 });
      this.burst(to.x, to.y - 8, 6, '#9edcff');
    }
    // Drips from the full can on its way back.
    if (q >= DIP_UP + 0.04 && Math.random() < 0.5) {
      const pose = this.dipPose(a);
      const y = (q < DIP_BACK ? to.y : pose.y) - pose.lift;
      this.sparks.push({ x: pose.x + (Math.random() - 0.5) * 14, y, vx: (Math.random() - 0.5) * 10, vy: 20 + Math.random() * 20, age: 0, life: 0.4, colour: '#3aa0e6' });
    }
  }

  /**
   * The water from the can: it leaves the spout going forward and a little up, arcs over and comes down on
   * (tx, ty). Drops run along the arc; where it lands it splashes and the earth gets dark and wet.
   */
  protected drawStream() {
    const w = this.stream;
    if (!w) return;
    const ctx = this.ctx;
    const t = this.time - w.t0;
    const c = w.look ?? WATER;
    const hands = this.hands();
    const [ax, ay] = this.facingStep();
    // The tip of the spout of the tipped can (measured on the can as it is drawn while pouring).
    const sx = hands.x + ax * 13;
    const sy = hands.y + 13 + ay * 4;
    const { tx, ty } = w;
    // Out and up first, then down: the top of the arc lies above the spout, about a third of the way.
    const cx = sx + (tx - sx) * 0.38;
    const cy = Math.min(sy, ty) - 34;
    const at = (u: number): [number, number] => [
      (1 - u) ** 2 * sx + 2 * (1 - u) * u * cx + u * u * tx,
      (1 - u) ** 2 * sy + 2 * (1 - u) * u * cy + u * u * ty,
    ];
    // The stream grows out of the spout, and at the end its tail leaves the spout and falls.
    const start = 0.18;
    const head = Math.min(1, Math.max(0, (t - start) / 0.28));
    const tail = Math.min(1, Math.max(0, (t - (w.dur - 0.3)) / 0.3));
    if (head <= 0 || tail >= 1) return;
    const thick = 6.5 * (1 - tail * 0.6);
    const path = () => {
      ctx.beginPath();
      for (let k = 0; k <= 24; k++) {
        const u = tail + (head - tail) * (k / 24);
        const [x, y] = at(u);
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    };
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = c.edge;
    ctx.lineWidth = thick + 3;
    path();
    ctx.stroke();
    ctx.strokeStyle = c.main;
    ctx.lineWidth = thick;
    path();
    ctx.stroke();
    ctx.strokeStyle = c.shine;
    ctx.lineWidth = 2;
    ctx.translate(-1, -1.5);
    path();
    ctx.stroke();
    ctx.restore();
    // Drops running down the stream, a few flying off it.
    ctx.save();
    ctx.fillStyle = c.drop;
    ctx.strokeStyle = 'rgba(31,51,80,.5)';
    ctx.lineWidth = 1;
    for (let k = 0; k < 7; k++) {
      const u = (t * 1.9 + k / 7) % 1;
      if (u < tail || u > head) continue;
      const [x, y] = at(u);
      const off = Math.sin(k * 7.3 + t * 3) * 3;
      ellipse(ctx, x + off, y + Math.cos(k * 3.1) * 2, 2.6, 2.6);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    // Where it lands: a wet patch that grows, rings and little splashes jumping up.
    const land = head >= 1 ? Math.min(1, (t - start - 0.28) / 0.6) : 0;
    if (land <= 0) return;
    ctx.save();
    ctx.fillStyle = `rgba(40,25,12,${0.28 * land})`;
    ellipse(ctx, tx, ty, 14 + land * 18, 6 + land * 7);
    ctx.fill();
    ctx.strokeStyle = c.ring;
    ctx.lineWidth = 2;
    for (let k = 0; k < 2; k++) {
      const q = (t * 2.4 + k / 2) % 1;
      ctx.globalAlpha = (1 - q) * (1 - tail);
      ellipse(ctx, tx, ty, 6 + q * 22, 2.5 + q * 8);
      ctx.stroke();
    }
    ctx.globalAlpha = 1 - tail;
    ctx.fillStyle = c.splash;
    for (let k = 0; k < 5; k++) {
      const q = (t * 2.2 + k * 0.37) % 1;
      const dir = ((k % 2) * 2 - 1) * (0.5 + (k % 3) * 0.35);
      ellipse(ctx, tx + dir * q * 22, ty - Math.sin(q * Math.PI) * (12 + (k % 3) * 5), 2, 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /** Island: the sound of the player's hands at work. A tool can have a sound of its own (see TOOL_SOUND). */
  protected actSound(kind: Anim['kind'], dur: number, item: Held) {
    const own = item.kind === 'tool' || item.kind === 'thing' ? TOOL_SOUND[item.art] : undefined;
    if (own) {
      // A tool that is used a few times in a row (three snips) sounds that often.
      for (let at = 0; at < Math.max(0.1, dur - 0.15); at += 0.32) play(own, { at });
    } else if (kind === 'dig') play('dig');
    else if (kind === 'pour') play('pour', { dur });
    else if (kind === 'dip') play('gurgle');
    else if (kind === 'turn') play('ratchet', { dur: Math.min(dur, 2.4) });
    else play('rattle');
  }

  /** Island: the tool that is in the player's hands whenever they are free. */
  protected idleTool(): Held | null {
    return null;
  }

  /** The thing hops from where it lies into the player's hands. */
  protected pickUp(item: Carry, x: number, y: number) {
    this.s.carry = item;
    play(this.carrySound(item));
    this.hopAt = this.time;
    this.catching = this.time + 0.38;
    this.burst(x, y, 6, '#ffffff');
    this.flights.push({ t0: this.time, dur: 0.38, from: { x, y }, to: () => this.hands(), item });
  }

  /** The thing in the player's hands flies to where it belongs; `done` runs when it lands. */
  protected putDown(key: string, x: number, y: number, done: () => void) {
    const item = this.s.carry;
    if (!item) return done();
    this.s.carry = null;
    this.hopAt = this.time;
    this.arrive.set(key, this.time + 0.42);
    this.flights.push({ t0: this.time, dur: 0.42, from: this.hands(), to: () => ({ x, y }), item, done });
  }

  /** Puts what the player holds on the ground in front of their feet, to pick up again later. */
  drop() {
    const s = this.s;
    const item = s.carry;
    if (!this.canDrop() || !item) return;
    const p = this.p;
    const ahead = p.facing === 'side' ? [p.flip ? -26 : 26, 6] : p.facing === 'up' ? [26, -4] : [26, 10];
    this.anim = null;
    // An animal jumps out of your arms and is its lively self again.
    if (this.release(p.x + ahead[0], p.y + ahead[1], true)) {
      this.hopAt = this.time;
      play('jump');
      this.save();
      return;
    }
    const at = this.layDown(item, p.x + ahead[0], p.y + ahead[1]);
    this.putDown(dropKey(at), at.x, at.y - 10, () => {
      this.burst(at.x, at.y - 6, 6, '#ffffff');
      play(this.carrySound(item), { vol: 0.6, rate: 0.85 });
    });
    this.save();
  }

  /**
   * May the player put down what they hold, right now? Seeds are planted instead (and need no button);
   * litter goes in a bin, never back on the ground.
   */
  protected canDrop(): boolean {
    const item = this.s.carry;
    return !!item && item.kind !== 'seed' && item.kind !== 'litter' && this.s.started && !this.paused && !this.dialog && !this.voyage && !this.anim && this.time >= this.catching;
  }

  /**
   * Island: lets go of a carried animal, which is alive again rather than a thing on the ground.
   * True when the island took care of it. With `fly` it hops from your hands to (x, y); without (sailing
   * away) it is back at once, where it lives.
   */
  protected release(x: number, y: number, fly: boolean): boolean {
    const id = this.heldPet();
    if (!id) return false;
    const index = this.g.animals.findIndex((a) => a.id === id);
    const a = this.g.animals[index];
    // Sailing away (or an animal this island does not have): it stays where you last put it down.
    if (!fly || !a) {
      this.s.carry = null;
      return true;
    }
    const at = this.petSpot(a, x, y);
    this.landingPet = id;
    this.putDown(`pet:${id}`, at.x, at.y - 10, () => {
      this.landingPet = null;
      (this.s.homes ??= {})[`${this.isleIndex}:${id}`] = [Math.round(at.x), Math.round(at.y)];
      this.errands.delete(id);
      // It rests a moment where it landed, then roams on from there.
      const t = this.time;
      this.roams.set(id, { x: at.x, y: at.y, tx: at.x, ty: at.y, t0: t, dur: 0, until: t + 1.5 + Math.random() * 2, flip: at.x < this.p.x });
      this.poked.set(`animal:${id}`, { t0: t, how: 'hop' });
      this.appeared.set(id, -10);
      this.burst(at.x, at.y - 14, 8, '#ff6b8a');
      voice(a.art, { vol: 0.7 });
      this.save();
    });
    return true;
  }

  /** The animal in the player's arms, if any (its id). */
  protected heldPet(): string | null {
    const c = this.s.carry;
    return c?.kind === 'thing' && c.tag.startsWith(PET_TAG) ? c.tag.slice(PET_TAG.length) : null;
  }

  /** The animal flying from your arms to the ground right now: not drawn where it lived until it lands. */
  protected landingPet: string | null = null;

  /** Small enough to pick up: not a swimmer, not a bee, not a sheep. */
  protected liftable(a: Animal): boolean {
    return !a.swim && !NO_LIFT.has(a.art) && animalH(a) <= PET_LIFT;
  }

  /** Where an animal lives: where the player last put it down, else where the island has it. */
  protected homeOf(a: Animal): [number, number] {
    return this.s.homes?.[`${this.isleIndex}:${a.id}`] ?? [a.x, a.y];
  }

  /** A small animal hops into your arms, says something sweet, and goes where you go. */
  protected holdPet(p: Poke) {
    const id = p.animal!;
    const a = this.g.animals.find((n) => n.id === id);
    if (!a) return;
    // Was it off to eat a fruit? That fruit is free again for another animal.
    const e = this.errands.get(id);
    if (e) {
      const f = this.fruit.find((n) => n.id === e.fruit);
      if (f && !e.ate) f.claimed = undefined;
      this.errands.delete(id);
    }
    this.face(p.x, p.y);
    this.pickUp({ kind: 'thing', art: onFoot(a.art), tag: `${PET_TAG}${id}` }, p.x, p.y - Math.min(p.tall * 0.5, 40));
    if (!voice(a.art, { at: 0.15, vol: 0.8 })) play('good', { at: 0.15 });
    this.note(this.pokeSay(p));
    this.deed(`poke:animal`);
    this.deed(`art:${p.art}`);
    this.deed('pet');
    this.save();
  }

  /**
   * Where an animal you let go lands: in front of you if it can be there, else at your feet, else close by
   * on land (a walker never lands in the water or on a street). A flier can go anywhere.
   */
  protected petSpot(a: Animal, x: number, y: number): { x: number; y: number } {
    if (a.fly) return { x, y };
    const solids = this.solids();
    const ok = (px: number, py: number) => this.animalGround(px, py, solids) && this.animalMay(px, py);
    if (ok(x, y)) return { x, y };
    const p = this.p;
    if (ok(p.x, p.y + 4)) return { x: p.x, y: p.y + 4 };
    for (let r = 20; r <= 120; r += 20) {
      for (let k = 0; k < 12; k++) {
        const ang = (k / 12) * Math.PI * 2;
        const px = p.x + Math.cos(ang) * r;
        const py = p.y + Math.sin(ang) * r * 0.6;
        if (ok(px, py)) return { x: px, y: py };
      }
    }
    const [hx, hy] = this.homeOf(a);
    return { x: hx, y: hy };
  }

  /** Adds a thing to the ground of this island at (about) x, y; returns where it lies. */
  protected layDown(item: Carry, x: number, y: number): Dropped {
    const s = this.s;
    s.dropped ??= [];
    // It lies the way it was held: a can keeps pointing its spout where it pointed in your hands.
    const flip = this.heldFlip(item) !== this.p.flip;
    let at: Dropped = { carry: item, x: Math.round(x), y: Math.round(y), isle: this.isleIndex, ...(flip ? { flip } : {}) };
    // Two things never share one spot (they are known by it).
    while (s.dropped.some((d) => d.isle === at.isle && dropKey(d) === dropKey(at))) at = { ...at, x: at.x + 3 };
    s.dropped.push(at);
    this.appeared.set(dropKey(at), this.time + 0.42);
    return at;
  }

  /** The things lying around on this island. */
  protected droppedHere(): Dropped[] {
    return (this.s.dropped ?? []).filter((d) => d.isle === this.isleIndex && !this.canNotYet(d));
  }

  /** Kanjereiland's watering can only shows up at the pond once all the litter is sorted. */
  protected canNotYet(d: Dropped): boolean {
    return d.isle === 0 && d.carry.kind === 'can' && this.s.sorted.length < M.LITTER.length;
  }

  /** With free hands, the arrow first points at the nearest thing you put down (not at fruit): you will need it. */
  /** A tool to keep: put down, it stays where it is until a job needs it (the job's own arrow says when). */
  protected isTool(item: Carry): boolean {
    return item.kind === 'shovel' || this.heldFlip(item);
  }

  protected droppedGoal(): { x: number; y: number; h: number; wide?: boolean } | null {
    if (this.s.carry) return null;
    // Tools you set down (shovel, watering can, the farm's can too) are not a goal: the job's own arrow says when you need them.
    const here = this.droppedHere().filter((d) => !(d.carry.kind === 'thing' && d.carry.tag === FOOD_TAG) && !this.isTool(d.carry));
    let best: Dropped | null = null;
    for (const d of here) if (!best || dist(this.p.x, this.p.y, d.x, d.y) < dist(this.p.x, this.p.y, best.x, best.y)) best = d;
    return best && { x: best.x, y: best.y, h: 40 };
  }

  /** Where the player's hands are. */
  protected hands(): { x: number; y: number } {
    const p = this.p;
    const side = (p.facing === 'side' ? 16 : p.facing === 'up' ? 17 : 0) * (p.flip ? -1 : 1);
    return { x: p.x + side, y: p.y - 27 };
  }

  /** True while something thrown at this bin, planting place or windmill is still in the air. */
  protected landing(key: string): boolean {
    return (this.arrive.get(key) ?? 0) > this.time;
  }

  protected cheer(x: number, y: number) {
    play('good');
    lookEmote(this.look, 'joy', 1.6);
    this.burst(x, y, 14, '#ffd23f');
    this.burst(x, y, 6, '#ffffff');
  }

  // ---------- sound ----------

  /** How well something at (x, y) is heard from where the player stands: 1 right next to it, 0 beyond `reach`. */
  protected hears(x: number, y: number, reach = 700): number {
    const q = Math.max(0, 1 - dist(this.p.x, this.p.y, x, y) / reach);
    // With a screen on top of the island, the island is heard from further away.
    return q * q * (this.paused ? 0.3 : 1);
  }

  /** A sound made somewhere on the island: softer the further away it is, and from the side it is on. */
  protected sfx(name: SoundName, x: number, y: number, reach = 700, opt: Opt = {}) {
    const vol = this.hears(x, y, reach) * (opt.vol ?? 1);
    if (vol >= 0.02) play(name, { ...opt, vol, pan: Math.max(-0.8, Math.min(0.8, (x - this.p.x) / 500)) });
  }

  /** The call of an animal (by its picture) somewhere on the island. False when that animal has no call. */
  protected call(art: string, x: number, y: number, reach = 600, opt: Opt = {}): boolean {
    const vol = this.hears(x, y, reach) * (opt.vol ?? 1);
    return vol < 0.02 ? true : voice(art, { ...opt, vol, pan: Math.max(-0.8, Math.min(0.8, (x - this.p.x) / 500)) });
  }

  /** Somebody starts to speak: a few babbling syllables, each person in a voice of their own. */
  protected babble(who: string) {
    let n = 0;
    for (const ch of who) n = (n * 31 + ch.charCodeAt(0)) % 997;
    play('talk', { rate: who === 'bo' ? 1.7 : 0.8 + (n % 7) * 0.09 });
  }

  /** What picking a thing up (or putting it down) sounds like: by what it is made of. */
  protected carrySound(item: Carry): SoundName {
    if (item.kind === 'sapling') return 'rustle';
    if (item.kind === 'kit') return 'thud';
    if (item.kind === 'can' || item.kind === 'shovel') return 'clank';
    if (item.kind === 'seed') return item.dug ? 'pluck' : 'rustle';
    // Litter is mostly paper and plastic; a carrot here is a handful of peels.
    if (item.kind === 'litter') {
      const kind = litterItem(item);
      return kind === 'box' ? 'rustle' : kind === 'carrot' ? 'squish' : CARRY_SOUND.find(([words]) => words.test(kind))?.[1] ?? 'rustle';
    }
    const what = item.art;
    return CARRY_SOUND.find(([words]) => words.test(what))?.[1] ?? 'flip';
  }

  /** Poking something that opens a screen: a door for a building, a tap for anything else. */
  protected openSound(_p: Poke): SoundName {
    return 'tap';
  }

  /** What poking a thing sounds like: an animal calls, leaves rustle, a door is knocked on. */
  protected pokeSound(p: Poke) {
    if (p.animal || p.how === 'hop') {
      if (!this.call(p.art, p.x, p.y, 900)) play('good');
    } else if (p.verb === 'done') play('good');
    else if (p.how === 'spin') play('whoosh');
    else if (p.verb === 'shake') play('leaves');
    else if (p.verb === 'knock' || p.verb === 'peek') play('knock');
    else if (p.verb === 'splash' || p.verb === 'dive') play('plop');
    else if (p.verb === 'push') play('clunk');
    else if (p.verb === 'wonder') {
      play('sparkle', { vol: 0.7 });
      play('whoosh', { at: 0.25, vol: 0.35, rate: 0.7 });
    }
    else if (p.key.startsWith('bin')) play('clang', { vol: 0.6 });
    else play('tap');
  }

  /** What the player walks on right here. */
  protected ground(): Ground {
    const p = this.p;
    const pier = this.g.pier;
    if (p.x > pier.x && p.x < pier.x + pier.w && p.y > pier.y) return 'wood';
    if (this.g.theme.snow) return 'snow';
    if (!this.probe.isPointInPath(this.grass, p.x, p.y)) return 'sand';
    return this.pathPts.some(([px, py]) => dist(p.x, p.y, px, py) < 30) ? 'sand' : 'grass';
  }

  /** The sound of getting about: footsteps. Islands add wheels, runners and engines. */
  protected moveSound() {
    if (!this.p.moving || this.riding()) return;
    const n = Math.floor(this.p.phase / Math.PI);
    if (n === this.stepNo) return;
    this.stepNo = n;
    step(this.ground(), 0.9);
  }
  private stepNo = 0;

  /** Now and then an animal you know calls, when you are near enough to hear it. */
  private chorus(dt: number) {
    this.callWait -= dt;
    if (this.callWait > 0) return;
    this.callWait = 5 + Math.random() * 7;
    const near = this.friends().filter((f) => dist(this.p.x, this.p.y, f.x, f.y) < 420);
    const one = near[Math.floor(Math.random() * near.length)];
    if (one) this.call(one.art, one.x, one.y, 520, { vol: 0.6 });
  }
  private callWait = 6;

  /** The island got healthier: a little run of notes every quarter of the way. */
  private healthChime() {
    const q = Math.floor(this.health() / 25);
    if (this.healthStep >= 0 && q > this.healthStep) play('chime', { at: 0.6 });
    this.healthStep = q;
  }
  private healthStep = -1;

  protected burst(x: number, y: number, n: number, colour: string) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 60 + Math.random() * 120;
      this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, age: 0, life: 0.6 + Math.random() * 0.5, colour });
    }
  }

  /** Island: remembers where the player stands. */
  protected storePlace() {
    this.s.x = Math.round(this.p.x);
    this.s.y = Math.round(this.p.y);
  }

  protected save() {
    // At sea there is no place on the island to remember.
    if (!this.voyage) this.storePlace();
    try {
      localStorage.setItem(scoped(SAVE_KEY), JSON.stringify(this.s));
    } catch {
      // Without storage the game still works; it just starts over next time.
    }
  }

  // ---------- the world as it is right now ----------

  protected inPond(x: number, y: number, pad: number): boolean {
    return this.g.ponds.some((pond) => ((x - pond.x) / (pond.rx + pad)) ** 2 + ((y - pond.y) / (pond.ry + pad)) ** 2 < 1);
  }

  protected walkable(x: number, y: number): boolean {
    const pier = this.g.pier;
    if (x > pier.x + 8 && x < pier.x + pier.w - 8 && y > pier.y && y < pier.y + pier.h - 10) return true;
    return this.probe.isPointInPath(this.sand, x, y) && !this.inPond(x, y, 8);
  }

  /** The two posts of Oma Tine's stall. */
  protected shopSolids(): Circle[] {
    const { x, y } = this.g.shop;
    return [{ x: x - 32, y: y - 14, r: 26 }, { x: x + 32, y: y - 14, r: 26 }];
  }

  /** Island: everything the player bumps into. */
  protected solids(): Circle[] {
    const list: Circle[] = [
      { x: M.FACTORY.x, y: M.FACTORY.y - 45, r: 82 },
      { x: M.NURSERY.x, y: M.NURSERY.y - 12, r: 36 },
      ...M.HOUSES.map(([x, y]) => ({ x, y: y - 34, r: 52 })),
      ...M.TREES.map((t) => ({ x: t.x, y: t.y - 6, r: 15 })),
      ...M.BINS.map((b) => ({ x: b.x, y: b.y - 10, r: 24 })),
      ...M.NPCS.map((n) => ({ x: n.x, y: n.y - 4, r: 13 })),
      ...M.STUMPS.map(([x, y]) => ({ x, y: y - 5, r: 11 })),
    ];
    list.push({ x: M.LEVER.x, y: M.LEVER.y - 8, r: 20 });
    list.push({ x: M.SHED.x, y: M.SHED.y - 44, r: 56 });
    list.push(...this.shopSolids());
    this.s.spots.forEach((n, i) => n >= PLANTED && list.push({ x: M.SPOTS[i][0], y: M.SPOTS[i][1] - 4, r: 13 }));
    this.s.mills.forEach((m, i) => m > 0 && list.push({ x: M.MILLS[i][0], y: M.MILLS[i][1], r: 12 }));
    return list;
  }

  /** Is the island (as drawn) this healthy? The drawn value creeps up to the real one, so half a point counts. */
  protected reached(at: number): boolean {
    return this.shown >= at - 0.5;
  }

  protected visible(key: string, at: number): boolean {
    // An animal in your arms (or on its way down from them) is drawn there, not where it lived.
    if (key === this.heldPet() || key === this.landingPet) return false;
    if (!this.reached(at)) return false;
    if (!this.appeared.has(key)) this.appeared.set(key, this.shown - at > 1.5 ? -10 : this.time);
    return true;
  }

  /** Where an animal is at this moment. */
  protected animalAt(a: Animal, index: number): Pos {
    if (a.leap) {
      const l = this.leapAt(a, index);
      const q = l.hop ?? 0;
      return { x: l.x, y: l.y, lift: l.hop === null ? 0 : LEAP.height * 4 * q * (1 - q), flip: l.dir < 0 };
    }
    const home = a.swim ? this.wander(a, index) : this.roamAt(a, index);
    const e = this.errands.get(a.id);
    if (!e || this.time < e.t0) return home;
    // On the way there or back: a straight line; a bird flies over in an arc, others hop along.
    const trip = (from: { x: number; y: number }, to: { x: number; y: number }, q: number): Pos => ({
      x: from.x + (to.x - from.x) * q,
      y: from.y + (to.y - from.y) * q,
      lift: hovers(a) ? home.lift
        : isBird(a) ? Math.sin(Math.PI * q) * Math.min(70, dist(from.x, from.y, to.x, to.y) * 0.3)
          : Math.abs(Math.sin(this.time * 14)) * 7,
      flip: to.x < from.x,
      wings: isBird(a) && q > 0.04 && q < 0.96 ? { beat: this.time, glide: q > 0.8 } : undefined,
    });
    const at = { x: e.tx, y: e.ty };
    if (e.back) {
      const q = (this.time - e.back.t0) / e.go;
      return q >= 1 ? home : trip(e.back.from, home, q);
    }
    const q = (this.time - e.t0) / e.go;
    if (q < 1) return trip(e.from, at, q);
    // At the fruit: nibbling (a bird pecks at it).
    const flip = e.tx < e.from.x;
    if (isBird(a)) return { ...at, lift: 0, flip, rot: Math.max(0, Math.sin(this.time * 9)) * 0.45 * (flip ? -1 : 1) };
    return { ...at, lift: a.fly ? 8 : Math.abs(Math.sin(this.time * 9)) * 2, flip };
  }

  /** Where a leaper is now: back and forth past its home, under water and in leaps. */
  protected leapAt(a: Animal, index: number): LeapPos {
    const t = this.time + index * 3.7;
    const round = Math.floor(t / LEAP_ROUND);
    const u = t - round * LEAP_ROUND;
    const dir = round % 2 === 0 ? 1 : -1;
    const start = a.x - (dir * LEAP_RUN) / 2;
    // Its line wanders a little up and down the water over the rounds.
    const y = a.y + Math.sin(round * 1.7 + index) * 22;
    const at = (run: number) => start + dir * run;
    if (u < LEAP.under) {
      const q = u / LEAP.under;
      // Speeding up towards the first leap; the splash of the last one still fading.
      const lastIn = u < 0.9 ? { q: u / 0.9, x: at(0) } : null;
      return { x: at(LEAP.underRun * q * q), y, dir, hop: null, under: q, out: null, in: lastIn };
    }
    let v = u - LEAP.under;
    let run = LEAP.underRun;
    for (let j = 0; j < LEAP.leaps; j++) {
      if (v < LEAP.hop) {
        const q = v / LEAP.hop;
        return { x: at(run + LEAP.hopRun * q), y, dir, hop: q, under: 0, out: v < 0.8 ? v / 0.8 : null, in: null };
      }
      v -= LEAP.hop;
      run += LEAP.hopRun;
      if (j < LEAP.leaps - 1 && v < LEAP.gap) {
        const q = v / LEAP.gap;
        return { x: at(run + LEAP.gapRun * q), y, dir, hop: null, under: 1, out: null, in: { q: Math.min(1, v / 0.9), x: at(run) } };
      }
      v -= LEAP.gap;
      run += LEAP.gapRun;
    }
    return { x: at(LEAP_RUN), y, dir, hop: null, under: 1, out: null, in: null };
  }

  /**
   * A leaper: under water a faint shape with a little wake on the surface; in a leap the whole animal, tilted
   * along its arc, half in the water as it comes out and dives back in, with a splash each time.
   */
  protected drawLeaper(a: Animal, index: number, health: number, scale: number) {
    const ctx = this.ctx;
    const img = this.imgs.get(a.art);
    if (!img?.naturalWidth) return;
    const l = this.leapAt(a, index);
    const h = animalH(a) * 2.3 * scale; // the picture has room around the dolphin
    const w = (h * img.naturalWidth) / img.naturalHeight;
    const t = this.time;
    if (l.in) this.drawSplash(l.in.x, l.y, l.in.q, health, 1.15);
    const body = (cx: number, cy: number, rot: number, alpha: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot * l.dir);
      ctx.scale(l.dir, 1);
      ctx.globalAlpha = alpha;
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      ctx.restore();
    };
    // The water line wobbles, so it is never cut off with a ruler.
    const water = (above: boolean) => {
      ctx.beginPath();
      const left = l.x - w;
      const right = l.x + w;
      ctx.moveTo(left, l.y);
      for (let k = 0; k <= 12; k++) ctx.lineTo(left + ((right - left) * k) / 12, l.y + Math.sin(t * 4 + k * 1.3) * 1.5);
      ctx.lineTo(right, above ? l.y - h * 4 : l.y + h * 2);
      ctx.lineTo(left, above ? l.y - h * 4 : l.y + h * 2);
      ctx.closePath();
    };
    /** Faint under the surface, all of it above. */
    const dunked = (cy: number, rot: number, fade = 1) => {
      ctx.save();
      water(false);
      ctx.clip();
      body(l.x, cy, rot, 0.22 * fade);
      ctx.restore();
      ctx.save();
      water(true);
      ctx.clip();
      body(l.x, cy, rot, fade);
      ctx.restore();
    };
    if (l.hop === null) {
      // Gliding along just under the surface: the body a faint shape, only the fin cutting through the water,
      // with a ripple around it. Deeper right after a dive, coming up towards the next leap.
      const fade = Math.min(1, 0.3 + l.under * 4);
      const sink = h * (0.2 - 0.05 * Math.min(1, l.under * 2));
      dunked(l.y + sink, Math.sin(t * 7) * 0.04, fade);
      const fx = l.x - l.dir * w * 0.04;
      ctx.strokeStyle = `rgba(255,255,255,${0.6 * fade})`;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ellipse(ctx, fx, l.y + 2, w * 0.09, w * 0.025);
      ctx.stroke();
      // Two little waves trailing behind the fin.
      ctx.strokeStyle = `rgba(255,255,255,${0.35 * fade})`;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(fx - l.dir * w * 0.08, l.y + 2 + side * 3);
        ctx.lineTo(fx - l.dir * w * 0.28, l.y + 2 + side * 9);
        ctx.stroke();
      }
      return;
    }
    const q = l.hop;
    // Up out of the water and back in: its middle starts and ends below the surface.
    const deep = h * 0.14;
    const lift = (LEAP.height + deep) * 4 * q * (1 - q) - deep;
    // Tilted along its arc, but never steeper than a real dolphin comes out and dives in.
    const rot = Math.max(-0.7, Math.min(0.7, -Math.atan2((LEAP.height + deep) * 4 * (1 - 2 * q), LEAP.hopRun)));
    // Its shadow on the water, smaller the higher it is.
    ctx.fillStyle = `rgba(20,50,80,${0.14 * Math.max(0, 1 - lift / LEAP.height / 1.4)})`;
    ellipse(ctx, l.x, l.y + 6, w * 0.3, h * 0.07);
    ctx.fill();
    dunked(l.y - lift - h * 0.04, rot);
    if (l.out !== null) this.drawSplash(l.x - l.dir * LEAP.hopRun * q * 0.9, l.y, l.out, health, 1.15);
  }

  /** Where a swimmer is while it paddles about near its home. */
  protected wander(a: Animal, index: number): { x: number; y: number; lift: number; flip: boolean } {
    const k = this.time * 0.35 + index * 2.1;
    return {
      x: a.x + Math.cos(k) * 26,
      y: a.y + Math.sin(k * 1.3) * 26 * 0.4,
      lift: Math.abs(Math.sin(this.time * 2.4 + index)) * 3,
      flip: Math.sin(k) > 0,
    };
  }

  /** Where a roaming animal is now, and how it moves: walkers hop, birds hop and flutter, insects hover. */
  protected roamAt(a: Animal, index: number): Pos {
    const t = this.time;
    const r = this.roams.get(a.id);
    if (!r) {
      const [hx, hy] = this.homeOf(a);
      return { x: hx, y: hy, lift: hovers(a) ? 40 : 0, flip: false };
    }
    const q = r.dur > 0 ? Math.min(1, Math.max(0, (t - r.t0) / r.dur)) : 1;
    const going = q > 0 && q < 1;
    const d = dist(r.x, r.y, r.tx, r.ty);
    // A flight starts and ends slowly; walking and hopping keep one pace.
    const k = r.flight ? q * q * (3 - 2 * q) : q;
    let x = r.x + (r.tx - r.x) * k;
    let y = r.y + (r.ty - r.y) * k;
    if (r.flight && d > 0) {
      // A flight swoops a little to one side instead of going in a ruler-straight line.
      const bend = Math.sin(Math.PI * k) * d * 0.18 * (r.t0 % 2 < 1 ? 1 : -1);
      x += (-(r.ty - r.y) / d) * bend;
      y += ((r.tx - r.x) / d) * bend * 0.6;
    }
    const sign = r.flip ? -1 : 1;
    if (hovers(a)) {
      // Fluttering about: never quite still, never quite straight.
      const wob = a.art === 'g-butterfly' ? 12 : 6;
      x += Math.sin(t * 2.3 + index) * wob;
      y += Math.sin(t * 3.1 + index * 1.7) * wob * 0.5;
      return { x, y, lift: 40 + Math.sin(t * 3 + index) * 8, flip: r.flip };
    }
    if (isBird(a)) {
      if (going && r.flight) {
        // Off the ground with a jump, wings out; up in an arc, the body tilting up when it takes off and
        // down when it lands, and gliding in with the wings held up for the last bit.
        const lift = Math.sin(Math.PI * q) * Math.min(110, 20 + d * 0.3);
        const wings = q > 0.03 && q < 0.97 ? { beat: t - r.t0, glide: q > 0.82 } : undefined;
        return { x, y, lift, flip: r.flip, rot: -(1 - 2 * q) * 0.12 * sign, wings };
      }
      if (going) {
        const hops = Math.max(1, Math.round(d / 22));
        return { x, y, lift: Math.abs(Math.sin(Math.PI * hops * q)) * 7, flip: r.flip };
      }
      // Sitting: now and then it pecks at the ground.
      const ph = (t * 0.8 + index * 0.37) % 1;
      const peck = ph > 0.55 && ph < 0.8 ? Math.sin(((ph - 0.55) / 0.25) * Math.PI * 2) ** 2 : 0;
      return { x, y, lift: 0, flip: r.flip, rot: peck * 0.45 * sign };
    }
    const hop = going ? Math.abs(Math.sin((t - r.t0) * 10 + index)) * Math.max(2, animalH(a) * 0.07) : 0;
    return { x, y, lift: hop, flip: r.flip };
  }

  /** Can an animal stand here? Land, not in a pond, not inside something. */
  protected animalGround(x: number, y: number, solids: Circle[]): boolean {
    return this.probe.isPointInPath(this.sand, x, y) && !this.inPond(x, y, 14) && !solids.some((c) => dist(x, y, c.x, c.y) < c.r + 8);
  }

  /**
   * Where tall things hide what stands just behind them: a box on the ground point (x, y) of a thing, `w` to each
   * side and `h` up. An animal never stops in one, or it would sit hidden behind a stall or a house.
   */
  protected covers(solids: Circle[]): { x: number; y: number; w: number; h: number }[] {
    const { x, y } = this.g.shop;
    return [
      { x, y, w: 100, h: 200 },
      ...this.roomSpots().map((r) => ({ x: r.x, y: r.y, w: Math.max(r.r, r.h * 0.45), h: r.h })),
      // Anything big you bump into (a building) stands up about three times as high as it is wide.
      ...solids.filter((c) => c.r >= 20).map((c) => ({ x: c.x, y: c.y + c.r * 0.5, w: c.r * 1.1, h: c.r * 3.2 })),
    ];
  }

  /** Would an animal at (x, y) be hidden behind something tall? */
  protected covered(x: number, y: number, covers: { x: number; y: number; w: number; h: number }[]): boolean {
    return covers.some((b) => y < b.y + 4 && y > b.y - b.h * 0.9 && Math.abs(x - b.x) < b.w + 10);
  }

  /** May an animal on foot be here? An island with streets keeps it off them, except on a zebra crossing. */
  protected animalMay(_x: number, _y: number): boolean {
    return true;
  }

  /** Both ends of every zebra crossing, for animals that want to get to the other side. */
  protected animalCrossings(): [number, number][][] {
    return [];
  }

  /** Can an animal on foot go straight from one place to the other? */
  protected animalWay(x: number, y: number, tx: number, ty: number, solids: Circle[]): boolean {
    // Some animals live right by a door: they may always walk out of what they stand in.
    solids = solids.filter((c) => dist(x, y, c.x, c.y) >= c.r + 8);
    const n = Math.max(1, Math.ceil(dist(x, y, tx, ty) / 10));
    for (let i = 1; i <= n; i++) {
      const px = x + ((tx - x) * i) / n;
      const py = y + ((ty - y) * i) / n;
      if (!this.animalGround(px, py, solids) || !this.animalMay(px, py)) return false;
    }
    return true;
  }

  /**
   * Every animal roams its whole island, a stretch at a time, with a rest in between. Those on foot stay
   * on the land and off the streets, unless they take a zebra crossing. Birds hop about and fly off now and
   * then; insects flutter wherever they like.
   */
  protected roam() {
    const t = this.time;
    let solids: Circle[] | null = null;
    this.g.animals.forEach((a, i) => {
      if (a.swim) return;
      let r = this.roams.get(a.id);
      if (!r) {
        const [hx, hy] = this.homeOf(a);
        r = { x: hx, y: hy, tx: hx, ty: hy, t0: t, dur: 0, until: t + Math.random() * 3, flip: Math.random() < 0.5 };
        this.roams.set(a.id, r);
      }
      const pos = this.roamAt(a, i);
      // Off to a fruit, or being petted: it stays where it is for now.
      if (this.errands.has(a.id) || (t >= r.t0 + r.dur && dist(this.p.x, this.p.y, pos.x, pos.y) < 70)) {
        if (t < r.t0 + r.dur) Object.assign(r, { x: pos.x, y: pos.y, tx: pos.x, ty: pos.y, dur: 0, then: undefined });
        r.until = Math.max(r.until, t + 1.2);
        return;
      }
      if (t < r.until) return;
      solids ??= this.solids();
      const next = this.roamNext(a, r, solids);
      const bird = isBird(a);
      const flight = bird && !!next.flight;
      const d = dist(r.tx, r.ty, next.x, next.y);
      const speed = hovers(a) ? 55 : bird ? (flight ? 210 : 60) : 26 + animalH(a) * 0.4;
      const dur = d / speed;
      const rest = hovers(a) ? 0.6 + Math.random() * 2 : bird ? 0.8 + Math.random() * 2.5 : 1.5 + Math.random() * 4;
      this.roams.set(a.id, {
        x: r.tx, y: r.ty, tx: next.x, ty: next.y, t0: t, dur, until: t + dur + (next.then ? 0.3 : rest),
        flip: Math.abs(next.x - r.tx) > 2 ? next.x < r.tx : bird ? Math.random() < 0.5 : r.flip, flight, then: next.then,
      });
    });
  }

  /** Where a roaming animal goes next from where it stands. */
  protected roamNext(a: Animal, r: Roam, solids: Circle[]): { x: number; y: number; flight?: boolean; then?: [number, number] } {
    const { tx: x, ty: y } = r;
    const stay = { x, y };
    if (r.then) return { x: r.then[0], y: r.then[1] };
    if (hovers(a)) {
      for (let k = 0; k < 12; k++) {
        const ang = Math.random() * Math.PI * 2;
        const len = 60 + Math.random() * 200;
        const nx = x + Math.cos(ang) * len;
        const ny = y + Math.sin(ang) * len * 0.7;
        if (this.probe.isPointInPath(this.sand, nx, ny) && !this.covered(nx, ny, this.covers(solids))) return { x: nx, y: ny };
      }
      return { x: a.x, y: a.y };
    }
    const bird = isBird(a);
    const flight = bird && Math.random() < 0.45;
    // Now and then an animal on foot heads for a zebra crossing nearby, and over it.
    if (!bird && Math.random() < 0.3) {
      const near = this.animalCrossings()
        .flatMap(([p, q]) => [[p, q], [q, p]] as [number, number][][])
        .filter(([p]) => dist(x, y, p[0], p[1]) < 450 && this.animalWay(x, y, p[0], p[1], solids));
      if (near.length) {
        const [p, q] = near[Math.floor(Math.random() * near.length)];
        return { x: p[0], y: p[1], then: q };
      }
    }
    const covers = this.covers(solids);
    for (let k = 0; k < 16; k++) {
      const ang = Math.random() * Math.PI * 2;
      const len = flight ? 200 + Math.random() * 380 : bird ? 25 + Math.random() * 50 : 50 + Math.random() * 180;
      const nx = x + Math.cos(ang) * len;
      const ny = y + Math.sin(ang) * len * 0.75;
      if (!this.animalGround(nx, ny, solids) || !this.animalMay(nx, ny) || this.covered(nx, ny, covers)) continue;
      if (flight || this.animalWay(x, y, nx, ny, solids)) return { x: nx, y: ny, flight };
    }
    return stay;
  }

  /** The thing the player could do right here: the nearest, or the one that was clicked once it is in reach. */
  protected findNear(): Inter | null {
    const { x, y } = this.p;
    const s = this.s;
    let best: Inter | null = null;
    let wanted: Inter | null = null;
    const offer: Offer = (kind, ix, iy, range, extra = {}) => {
      const d = dist(x, y, ix, iy);
      if (d > range) return;
      // Poking things is for fun: anything else in reach goes first.
      const a: Inter = { kind, x: ix, y: iy, d: d - range + (kind === 'poke' ? 1000 : 0), ...extra };
      if (!best || a.d < best.d) best = a;
      if (this.want && keyOf(a) === this.want) wanted = a;
    };

    this.everything(offer, this.p);
    if (s.carry?.kind === 'seed') {
      // A flower goes into the ground in front of you, or else where you stand or beside you:
      // only offered on a spot where it may go, so it never says "plant here" on the pavement.
      const p = this.p;
      const ahead = p.facing === 'side' ? [p.flip ? -34 : 34, 4] : p.facing === 'up' ? [0, -30] : [0, 30];
      const spots = [ahead, [0, 6], [0, 30], [-34, 4], [34, 4], [0, -30]];
      const spot = spots.find(([dx, dy]) => this.freeGround(x + dx, y + dy));
      if (spot) offer('sow', x + spot[0], y + spot[1], 60);
    }
    return wanted ?? best;
  }

  /**
   * The thing under the mouse or finger (at a place in the world) that a click or tap would walk to and use.
   * Anything with an action counts, however far away the player is. A finger is less exact than
   * a mouse, so it gets a little more `room` around each thing.
   */
  /** Where the rainbow of a healed island stands: in the sea, left of the pier. */
  protected rainbowAt(): { x: number; y: number } {
    const pier = this.g.pier;
    return { x: pier.x - 120, y: pier.y + pier.h * 0.8 };
  }

  private picShapes = new Map<string, Shape | null>();
  private picGlows = new Map<string, HTMLCanvasElement>();

  /**
   * The picture an action is drawn with, where it stands and how tall: then pointing at it means
   * pointing at the picture itself, not at the grass or the sky around it. Only for things drawn
   * plainly from their picture (not animals, which move and hop, nor stand-in icons).
   */
  protected pointPic(a: Inter): { art: string; x: number; y: number; h: number; open?: boolean } | null {
    if (a.kind === 'house') {
      const r = this.roomSpots().find((spot) => spot.key === a.id);
      return r ? { art: r.art, x: r.x, y: r.y, h: r.h } : null;
    }
    // The boat: pointing anywhere on it (hull or sails) means going on board.
    if (a.kind === 'boat') {
      const img = this.imgs.get('boat-world');
      if (!img?.naturalWidth) return null;
      const b = boatBox(this.g.boat.x, this.g.boat.y, img);
      return { art: 'boat-world', x: b.left + b.w / 2, y: b.top + b.h * (1 - (this.foot.get('boat-world') ?? 0)), h: b.h };
    }
    // Pointed at somewhere else than where it is used: the picture drawn there, if it is the same one.
    const hit = a.isle?.hit;
    if (hit) {
      const d = this.drawnNear(a.isle!.art, hit.x, hit.y, hit.tall);
      return d && { art: a.isle!.art, ...d };
    }
    const ip = a.isle?.pic;
    if (ip) return { ...this.drawnAt(ip.art, a.x, a.y, ip.h), art: ip.art, open: ip.open };
    // A thing of an island drawn from the same picture as its button, right there: that picture counts.
    if (a.isle && !a.isle.person && !a.isle.zone) {
      const d = this.drawnNear(a.isle.art, a.x, a.y, a.isle.tall);
      if (d) return { art: a.isle.art, ...d };
    }
    const p = a.poke;
    if (p && !p.animal && !['tool-lever', 'loep', 'g-rainbow'].includes(p.art)) return { ...this.drawnAt(p.art, p.x, p.y, p.tall), art: p.art };
    return null;
  }

  /**
   * Where each picture was really drawn in the last frame (and is being drawn in this one): things bob on
   * the water, sit lower in it, sway, jump when used. The glow and the place to point at follow the drawing,
   * not the spot the thing was offered at, so a layer never has to repeat its drawing offsets.
   */
  private drawnLast = new Map<string, { x: number; y: number; h: number }[]>();
  private drawnNow = new Map<string, { x: number; y: number; h: number }[]>();

  /** The drawing of `art` nearest to (x, y), if there is one close enough to be that thing. */
  protected drawnNear(art: string, x: number, y: number, h: number): { x: number; y: number; h: number } | null {
    let best: { x: number; y: number; h: number } | null = null;
    let bestD = Math.max(36, h * 0.6);
    for (const d of this.drawnLast.get(art) ?? []) {
      const dd = Math.hypot(d.x - x, d.y - y);
      if (dd < bestD && d.h > h * 0.5 && d.h < h * 2) {
        best = d;
        bestD = dd;
      }
    }
    return best;
  }

  /** Where the picture of a thing offered at (x, y), `h` tall, really is: its drawing nearby, else (x, y) itself. */
  protected drawnAt(art: string, x: number, y: number, h: number): { x: number; y: number; h: number } {
    return this.drawnNear(art, x, y, h) ?? { x, y, h };
  }

  /** Where a picture lands in the world when drawn by `sprite` (without lift, turn or scale). */
  private picBox(pic: { art: string; x: number; y: number; h: number }) {
    const img = this.imgs.get(pic.art);
    if (!img?.naturalWidth) return null;
    const w = (pic.h * img.naturalWidth) / img.naturalHeight;
    const bottom = pic.y + pic.h * (this.foot.get(pic.art) ?? 0);
    return { img, left: pic.x - w / 2, top: bottom - pic.h, w, h: pic.h };
  }

  /**
   * Whether (wx, wy) is on the drawn part of the picture: within `pad` of it, or with a negative
   * `pad` at least that far inside its edge. Undefined: not known (yet).
   */
  protected onPic(pic: { art: string; x: number; y: number; h: number }, wx: number, wy: number, pad: number): boolean | undefined {
    const box = this.picBox(pic);
    if (!box) return undefined;
    if (!this.picShapes.has(pic.art)) this.picShapes.set(pic.art, shapeOf(box.img));
    const shape = this.picShapes.get(pic.art);
    if (!shape) return undefined;
    const k = shape.w / box.w; // shape pixels per world unit
    const cx = (wx - box.left) * k;
    const cy = (wy - box.top) * k;
    const solidAt = (x: number, y: number) => {
      const px = Math.floor(x);
      const py = Math.floor(y);
      return px >= 0 && py >= 0 && px < shape.w && py < shape.h && shape.solid[py * shape.w + px] === 1;
    };
    if (pad < 0) {
      // Inside, and still inside a step away in every direction.
      const r = -pad * k;
      if (!solidAt(cx, cy)) return false;
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        if (!solidAt(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r)) return false;
      }
      return true;
    }
    const r = Math.max(0, Math.round(pad * k));
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > r * r) continue;
        if (solidAt(cx + dx, cy + dy)) return true;
      }
    }
    return false;
  }

  private picDepths = new Map<string, number>();

  /**
   * How far the thickest part of a picture lies from its edge, in world units at this size: a deep
   * inset would leave nothing to point at on a thin thing (a drill, a pole), however tall it is.
   */
  protected picDepth(pic: { art: string; x: number; y: number; h: number }): number | undefined {
    const box = this.picBox(pic);
    if (!box) return undefined;
    if (!this.picShapes.has(pic.art)) this.picShapes.set(pic.art, shapeOf(box.img));
    const shape = this.picShapes.get(pic.art);
    if (!shape) return undefined;
    let deep = this.picDepths.get(pic.art);
    if (deep === undefined) {
      // Distance to the nearest empty pixel, in two sweeps (a chamfer distance transform).
      const { w, h, solid } = shape;
      const d = new Float32Array(w * h);
      for (let i = 0; i < d.length; i++) d[i] = solid[i] ? 1e6 : 0;
      const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          if (d[i]) d[i] = Math.min(d[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.41, at(x + 1, y - 1) + 1.41);
        }
      deep = 0;
      for (let y = h - 1; y >= 0; y--)
        for (let x = w - 1; x >= 0; x--) {
          const i = y * w + x;
          if (d[i]) d[i] = Math.min(d[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.41, at(x - 1, y + 1) + 1.41);
          deep = Math.max(deep, d[i]);
        }
      this.picDepths.set(pic.art, deep);
    }
    return deep * (box.w / shape.w);
  }

  /** A soft yellow edge around a picture, drawn under it: this is the thing you point at. */
  protected drawGlow(pic: { art: string; x: number; y: number; h: number }, pulse: number): boolean {
    const box = this.picBox(pic);
    if (!box) return false;
    let glow = this.picGlows.get(pic.art);
    if (!glow) this.picGlows.set(pic.art, (glow = glowOf(box.img)));
    const ctx = this.ctx;
    const e = 4 + pulse * 1.5;
    ctx.save();
    ctx.translate(0, -this.groundLift(pic.x, pic.y));
    ctx.globalAlpha = 0.9;
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      ctx.drawImage(glow, box.left + Math.cos(ang) * e, box.top + Math.sin(ang) * e, box.w, box.h);
    }
    ctx.restore();
    return true;
  }

  /**
   * How well (wx, wy) points at a box that stands on (x, y), reaches `tall` up and `wide` to each side.
   * Inside the box the score is below 0: the deeper inside (as a share of the box's own size, so a
   * small thing is not at a loss next to a big one), the lower. Outside it is the distance to the box
   * over `reach`: 1 or more is too far away to count.
   */
  protected boxScore(wx: number, wy: number, x: number, y: number, tall: number, wide: number, reach: number): number {
    const top = y - tall;
    const bottom = y + 6;
    const inX = wide - Math.abs(wx - x);
    const inY = Math.min(wy - top, bottom - wy);
    if (inX > 0 && inY > 0) return -Math.min(inX / wide, inY / ((bottom - top) / 2));
    return Math.hypot(Math.max(0, -inX), Math.max(0, -inY)) / reach;
  }

  /** Somebody to talk to or help: pointed at by their body and lit up with an outline (see `lightPerson`). */
  protected isPerson(a: Inter): boolean {
    return a.kind === 'talk' || !!a.isle?.person;
  }

  protected findHover(wx: number, seenY: number, room = 1): Inter | null {
    let best: Inter | null = null;
    // Whatever the pointer is most inside of wins; inside nothing, the nearest. Poking things is
    // for fun, so a real job at about the same place goes first.
    const offer: Offer = (kind, ix, iy, _range, extra = {}) => {
      const a: Inter = { kind, x: ix, y: iy, d: 0, ...extra };
      // On raised ground a thing is drawn higher: measure the pointer as if both stood on the plain grass.
      const up = this.groundLift(ix, iy);
      const wy = seenY + up;
      const tall = this.tallOf(a);
      const half = this.wideOf(a, tall);
      // A finger's extra room is for small things; a building is big enough as it is.
      const wide = half * (half > 70 ? 1 + (room - 1) / 2 : room);
      const reach = Math.min(wide, 44 * room);
      // Used from one place but pointed at on another (a ship in the water, used from the quay):
      // only the thing pointed at counts, not the spot where you stand to use it.
      const hit = a.isle?.hit;
      if (hit) {
        const hw = (hit.wide ?? Math.min(90, Math.max(28, hit.tall * 0.4))) * room;
        a.d = this.boxScore(wx, wy, hit.x, hit.y, hit.tall, hw, hw);
      } else a.d = this.boxScore(wx, wy, ix, iy, tall, wide, reach);
      // Something with a picture counts where its picture is: a finger gets a little room around a
      // small thing, but the grass next to a house or the sky above a tree is just somewhere to walk.
      // Somebody standing there: only their body counts, not the grass beside them or the air above.
      if (this.isPerson(a)) {
        // Roughly there first (cheap), then on their picture: a little inside its edge with the
        // mouse, a little room around it for a finger.
        // The box reaches a little below the feet: shoes and the ground they stand on still count.
        const d = this.boxScore(wx, wy, ix, iy + 6, tall + 12, tall * 0.4 + (room - 1) * 10, 1);
        if (d >= 0) return;
        const canvas = this.ctx.canvas;
        const dpr = canvas.width / (canvas.clientWidth || canvas.width);
        const dev = (x: number, y: number) => [(x - this.cam.x) * this.zoom * dpr, (y - this.cam.y) * this.zoom * dpr];
        const [fx, fy] = dev(ix, iy - up);
        const [px, py] = dev(wx, seenY);
        const unit = this.zoom * dpr;
        // Legs and shoes are thin: there (the lower part of the body) the mouse gets room around the
        // picture too, instead of having to be inside its edge.
        const low = iy - wy < tall * 0.4;
        const pad = room > 1 ? (room - 1) * 8 + (low ? 6 : 0) : low ? 7 : -3;
        const on = onPerson(canvas, fx, fy, px, py, pad * unit);
        if (on === false) return;
        // Not drawn lately (off screen, still loading): only the middle of the body counts.
        if (on === undefined && Math.abs(wx - ix) > tall * 0.12) return;
        a.d = Math.min(d, -0.05);
        if (!best || a.d < best.d) best = a;
        return;
      }
      const pic = this.pointPic(a);
      // A big thing (a house, a tree) only counts well inside its edge: the hand cursor is big, and
      // its fingertip near the edge (or a tap that just grazes it) still means walking there.
      // An open frame (a tripod, a rack) is all thin lines: there the picture itself counts, with a little room.
      const big = (half > 58 || tall >= 100) && !pic?.open;
      // On a thin or middle-sized thing the inset is at most a third of its thickest part, so it still has a body to point at.
      const depth = pic ? this.picDepth(pic) : undefined;
      const inset = Math.min(32, Math.max(20, tall * 0.16), depth !== undefined ? Math.max(3, depth * 0.33) : Infinity);
      const on = pic && this.onPic(pic, wx, wy, big ? -inset : 6 + (room - 1) * 12);
      if (on === true) a.d = Math.min(a.d, -0.05);
      // Off the picture (and its little room) is not on the thing: the grass beside it or the air above it is somewhere to walk.
      else if (on === false) a.d = 1;
      // Big things without a picture to go by: only on them, not around them.
      else if (half > 58 && a.d > 0) a.d = Math.max(a.d, a.d * 4);
      // The pond is one big thing to point at: the whole pond fills the can, not just its circle.
      if (kind === 'fill' && this.inPond(wx, wy, 6)) a.d = Math.min(a.d, -0.1);
      // Its own ground: anywhere on it will do, but something standing on it still goes first.
      const zone = a.isle?.zone;
      if (zone && ((wx - zone.x) / zone.rx) ** 2 + ((wy - zone.y) / zone.ry) ** 2 < 1) a.d = Math.min(a.d, 0.5);
      // Something to poke at only counts when you point (nearly) on it, not at the thing next to it.
      if (a.d >= (kind === 'poke' ? 0.3 : 1)) return;
      if (kind === 'poke') a.d += 0.25;
      if (!best || a.d < best.d) best = a;
    };
    this.everything(offer, { x: wx, y: seenY });
    return best;
  }

  /** Everything there is to do on the island right now. `at` is who is asking: the player, or the mouse. */
  protected everything(offer: Offer, at: { x: number; y: number }) {
    const s = this.s;
    this.offers(offer, at);
    // Buildings with a game inside.
    this.roomSpots().forEach((r) => offer('house', r.x, r.y, r.r + 22, { id: r.key }));
    offer('shop', this.g.shop.x, this.g.shop.y, 74);
    // A planted flower can be lifted and moved. With a seed in your hands the ground in front of you
    // is for sowing; with anything else in them, the flower tells you your hands are full.
    if (s.carry?.kind !== 'seed') {
      s.gifts.forEach((g, i) => {
        if ((g.isle ?? 0) !== this.isleIndex || this.landing(giftKey(g))) return;
        if (g.grow !== undefined) return; // still coming up: leave it be until it flowers
        // Not the flower you just put down: give it a moment before it offers to come out again.
        if (this.time - (this.appeared.get(giftKey(g)) ?? -9) < 2) return;
        offer('lift', g.x, g.y, LIFT_NEAR, { i });
      });
      // The flowers that came up by themselves can be moved just the same.
      if (this.isleIndex === 0) {
        M.FLOWERS.forEach((f, i) => !s.wild.includes(i) && this.visible(`f${i}`, f.at) && offer('lift', f.x, f.y, LIFT_NEAR, { i, id: 'wild' }));
      }
    }
    // Things the player put down can be picked up again (give them a moment first). With full hands
    // the button is there too: it tells you to put down what you hold first.
    {
      (s.dropped ?? []).forEach((d, i) => {
        if (d.isle !== this.isleIndex || this.canNotYet(d) || this.landing(dropKey(d))) return;
        if (this.time - (this.appeared.get(dropKey(d)) ?? -9) < 1) return;
        offer('grab', d.x, d.y, LIFT_NEAR, { i });
      });
    }
    this.g.animals.forEach((a, i) => {
      if (s.animals.includes(a.id) || !this.reached(a.at)) return;
      const pos = this.animalAt(a, i);
      offer('greet', pos.x, pos.y, 78, { animal: a.id });
    });
    const pier = this.g.pier;
    offer('boat', pier.x + pier.w / 2, pier.y + pier.h - 30, 70);
    // The rainbow of a healed island: tap it to hear that this island is clean.
    if (this.shown >= 99.5) {
      const r = this.rainbowAt();
      offer('poke', r.x, r.y, 140, {
        poke: { key: 'rainbow', x: r.x, y: r.y, tall: RAINBOW_H, art: 'g-rainbow', verb: 'look', how: 'bounce', say: 'rainbow', colour: '#ffd84a' },
      });
    }
    // With fruit in your hands, you can offer it to any animal you know (not all of them eat it).
    if (this.carriedFood()) this.friends().forEach((f) => offer('feed', f.x, f.y, 80, { animal: f.id }));
    // Fruit that fell out of a tree, once it lies still.
    this.fruit.forEach((f) => this.time > f.t0 + FRUIT_FALL && offer('fruit', f.x, f.y, 40, { id: f.id }));
    const poke = (p: Poke, range = 50) => offer('poke', p.x, p.y, range, { poke: p });
    // Animals you already know: a small one you can pick up (with free hands), a big one likes a pat.
    this.g.animals.forEach((a, i) => {
      if (!s.animals.includes(a.id) || !this.visible(a.id, a.at)) return;
      const pos = this.animalAt(a, i);
      const verb = !s.carry && this.liftable(a) ? 'hold' : 'pet';
      poke({ key: `animal:${a.id}`, x: pos.x, y: pos.y, tall: animalH(a) + pos.lift, art: a.art, verb, how: 'hop', animal: a.id, colour: '#ff6b8a' }, 70);
    });
    this.scenery(poke, at);
  }

  /** Island: everything that is just there to poke at. */
  protected scenery(poke: (p: Poke, range?: number) => void, at: { x: number; y: number }) {
    const s = this.s;
    M.TREES.forEach((tr, i) => poke({ key: `tree:${i}`, x: tr.x, y: tr.y, tall: 132, art: tr.art, verb: 'shake', how: 'shake', say: tr.art, colour: '#5cc46a' }, 56));
    s.spots.forEach((n, i) => {
      if (n < WATERED) return;
      const [x, y] = M.SPOTS[i];
      const art = i % 2 ? 'tree' : 'g-pine';
      poke({ key: `spot:${i}`, x, y, tall: 132, art, verb: 'shake', how: 'shake', say: art, colour: '#5cc46a' }, 50);
    });
    M.STUMPS.forEach(([x, y], i) => poke({ key: `stump:${i}`, x, y, tall: 40, art: 'stump', verb: 'look', how: 'bounce', say: 'stump', colour: '#9b6b43' }, 44));
    poke({ key: 'factory', x: M.FACTORY.x, y: M.FACTORY.y, tall: 215, wide: this.artWide('kolencentrale', 215), art: 'kolencentrale', verb: s.factoryOff ? 'done' : 'look', how: 'bounce', say: s.factoryOff ? 'factory-off' : 'factory', colour: s.factoryOff ? '#3fbf63' : '#8a8f98' }, 110);
    if (s.factoryOff) poke({ key: 'lever', x: M.LEVER.x, y: M.LEVER.y, tall: 100, art: 'tool-lever', verb: 'push', how: 'shake', say: 'lever', colour: '#ffd23f' }, 60);
    // Once all windmills stand the workshop is done: it says so, instead of doing nothing.
    const shedDone = this.millsDone() === M.MILLS.length;
    poke({ key: 'shed', x: M.SHED.x, y: M.SHED.y, tall: 170, wide: this.artWide('workshop', 170), art: 'workshop', verb: shedDone ? 'done' : 'knock', how: 'bounce', say: shedDone ? 'done' : 'workshop', colour: shedDone ? '#3fbf63' : '#ffd23f' }, 80);
    poke({ key: 'nursery', x: M.NURSERY.x, y: M.NURSERY.y, tall: 62, art: 'crate', verb: 'look', how: 'bounce', say: s.carry?.kind === 'sapling' ? 'crate-held' : 'crate', colour: '#5cc46a' }, 70);
    M.MILLS.forEach(([x, y], i) => s.mills[i] >= 1 && poke({ key: `mill:${i}`, x, y, tall: 150, art: 'tool-lever', verb: 'push', how: 'spin', say: 'mill', colour: '#ffffff' }, 60));
    // An empty building place keeps its secret until the workshop opens: a glimpse, and a riddle that gives a bit more away every time.
    if (!this.workshopOpen()) M.MILLS.forEach(([x, y], i) => s.mills[i] < 1 && poke({ key: `secret:${i}`, x, y, tall: 40, art: 'loep', verb: 'wonder', how: 'bounce', say: 'secret', colour: '#d9f2ff' }, 56));
    M.BINS.forEach((b) => poke({ key: `bin:${b.id}`, x: b.x, y: b.y, tall: 80, art: `bin-${b.id}`, verb: 'look', how: 'bounce', say: 'bin', bin: this.t.sorting.bins[b.id], colour: '#ffffff' }, 50));
  }

  /**
   * A poked empty building place: for a moment something tall and blurry shimmers up out of it, like a
   * memory of the future, and a question mark floats away. What it is stays a secret until it is built.
   */
  protected drawSecret(x: number, y: number, i: number) {
    const p = this.poked.get(`secret:${i}`);
    const ctx = this.ctx;
    const t = this.time;
    // Even untouched the place glints now and then, so you want to know what it is.
    const glint = Math.max(0, Math.sin(t * 1.3 + i * 2.1) - 0.93) / 0.07;
    if (glint > 0) {
      ctx.save();
      ctx.globalAlpha = glint * 0.9;
      ctx.fillStyle = '#ffffff';
      const gx = x - 14 + i * 11;
      ctx.translate(gx, y - 4);
      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        ctx.lineTo(Math.cos(a) * 7, Math.sin(a) * 7);
        ctx.lineTo(Math.cos(a + Math.PI / 4) * 2, Math.sin(a + Math.PI / 4) * 2);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    if (!p) return;
    const age = t - p.t0;
    const LIFE = 2.2;
    if (age > LIFE) return;
    const q = age / LIFE;
    // Fades in, holds, fades away; it flickers as if it is not quite there yet.
    const fade = Math.min(1, q * 5) * Math.min(1, (1 - q) * 3);
    const flicker = 0.75 + 0.25 * Math.sin(age * 23) * Math.sin(age * 7.3);
    ctx.save();
    ctx.globalAlpha = 0.32 * fade * flicker;
    ctx.filter = 'blur(5px)';
    const rise = 1 - Math.pow(1 - Math.min(1, q * 2.5), 3);
    ctx.translate(x, y);
    ctx.scale(1, 0.25 + 0.75 * rise);
    ctx.translate(-x, -y);
    drawMill(ctx, x, y, 3, t * 0.6, true);
    ctx.restore();
    // A glowing ring on the ground.
    ctx.save();
    ctx.globalAlpha = fade * 0.8;
    ctx.strokeStyle = '#d9f2ff';
    ctx.lineWidth = 3;
    ellipse(ctx, x, y, 27 + q * 22, 9.5 + q * 8);
    ctx.stroke();
    // The question mark drifts up and away.
    const qy = y - 60 - q * 70;
    ctx.globalAlpha = Math.min(1, (1 - q) * 2.5) * Math.min(1, q * 6);
    ctx.font = `900 ${34 + q * 8}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = INK;
    const qx = x + Math.sin(age * 3) * 8;
    ctx.strokeText('?', qx, qy);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('?', qx, qy);
    ctx.restore();
  }

  /** A green tick on something that is done, so you can see there is nothing left to do there. */
  protected drawTick(x: number, y: number, pulse = 0) {
    const ctx = this.ctx;
    const r = 15 + pulse * 1.5;
    ctx.save();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fff';
    ctx.fillStyle = '#3fbf63';
    ellipse(ctx, x, y, r, r);
    ctx.fill();
    ctx.stroke();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 6, y);
    ctx.lineTo(x - 1.5, y + 5);
    ctx.lineTo(x + 7, y - 5);
    ctx.stroke();
    ctx.restore();
  }

  /** How a poked thing moves right now: a sway, a jump or a squash. `spin` is extra turning for a windmill. */
  protected wob(key: string): { rot: number; lift: number; scale: number; spin: number } {
    const p = this.poked.get(key);
    const still = { rot: 0, lift: 0, scale: 1, spin: 0 };
    if (!p) return still;
    const q = (this.time - p.t0) / (p.how === 'spin' ? 2 : 0.8);
    const base = p.spun ?? 0; // a windmill keeps the turn it already had
    if (q < 0 || q >= 1) return p.how === 'spin' && q >= 1 ? { ...still, spin: base + 2.2 } : still;
    const fade = 1 - q;
    switch (p.how) {
      case 'shake':
        return { ...still, rot: Math.sin(q * 30) * 0.1 * fade };
      case 'hop':
        return { ...still, lift: Math.abs(Math.sin(q * Math.PI * 2)) * 18 * fade };
      case 'bounce':
        return { ...still, scale: 1 + Math.sin(q * 18) * 0.06 * fade };
      case 'spin':
        // Fast at first, then slowing down; stays turned that far afterwards.
        return { ...still, spin: base + 2.2 * (1 - fade * fade) };
    }
  }

  /** The fruit in the player's hands, if they are bringing one to an animal. */
  protected carriedFood(): string | null {
    const c = this.s.carry;
    return c?.kind === 'thing' && c.tag === FOOD_TAG ? c.art : null;
  }

  /** The animals of this island the player knows (and, unless `any`, that are out right now), and where they are. */
  protected friends(any = false): { id: string; art: string; x: number; y: number }[] {
    return this.g.animals.flatMap((a, i) => {
      if (!this.s.animals.includes(a.id) || a.id === this.heldPet() || !(any || this.visible(a.id, a.at))) return [];
      const pos = this.animalAt(a, i);
      return [{ id: a.id, art: a.art, x: pos.x, y: pos.y }];
    });
  }

  /** The animals you know that like this fruit. */
  protected eaters(food: string, any = false) {
    return this.friends(any).filter((f) => FOOD[f.art]?.includes(food));
  }

  /** "Bring the pear to Pluis!": to the nearest animal that likes it. */
  protected bringLine(food: string): string {
    const t = this.t.world.poke.food;
    const near = this.eaters(food, true).sort((x, y) => dist(this.p.x, this.p.y, x.x, x.y) - dist(this.p.x, this.p.y, y.x, y.y))[0];
    return fmt(t.carry, { fruit: t.names[food] ?? '', animal: near ? this.petName(near.id) : '' });
  }

  /** What the player calls an animal: the name they gave it, or else what it is. */
  protected petName(id: string): string {
    return this.s.names[id] ?? this.animalInfo(id).name;
  }

  /**
   * Fallen fruit draws a hungry animal: the nearest one that likes it comes over quickly and eats it,
   * unless the player picks it up first. Then the animal goes back home.
   */
  protected fetchFruit() {
    const t = this.time;
    for (const f of this.fruit) {
      if (f.claimed || t < f.t0 + FRUIT_FALL) continue;
      let best: { a: Animal; i: number; d: number } | null = null;
      this.g.animals.forEach((a, i) => {
        if (a.swim || this.errands.has(a.id) || !FOOD[a.art]?.includes(f.art) || !this.visible(a.id, a.at)) return;
        const pos = this.animalAt(a, i);
        const d = dist(pos.x, pos.y, f.x, f.y);
        if (d < FETCH_FAR && (!best || d < best.d)) best = { a, i, d };
      });
      if (!best) continue;
      const { a, i, d } = best as { a: Animal; i: number; d: number };
      f.claimed = a.id;
      // It stops just next to the fruit, on the side it comes from.
      const from = this.animalAt(a, i);
      const side = from.x < f.x ? -1 : 1;
      this.errands.set(a.id, {
        fruit: f.id, art: f.art, tx: f.x + side * 16, ty: f.y + 2, from, t0: t + FETCH_WAIT,
        go: Math.min(3, Math.max(0.6, d / (a.fly ? 260 : 180))),
      });
    }
    this.errands.forEach((e, id) => {
      const index = this.g.animals.findIndex((a) => a.id === id);
      const a = this.g.animals[index];
      if (e.back) {
        if (t > e.back.t0 + e.go) this.errands.delete(id);
        return;
      }
      const fruit = this.fruit.find((f) => f.id === e.fruit);
      if (!e.ate && !fruit) {
        // The player was quicker: it carries on roaming from wherever it is now.
        this.settle(a, index);
        return;
      }
      if (!e.ate && t >= e.t0 + e.go && fruit) {
        e.ate = t;
        this.fruit = this.fruit.filter((n) => n !== fruit);
        this.poked.set(`animal:${id}`, { t0: t, how: 'hop' });
        this.burst(e.tx, e.ty - 20, 10, '#ff6b8a');
        if (dist(this.p.x, this.p.y, e.tx, e.ty) < 420) {
          this.sfx('munch', e.tx, e.ty, 600);
          this.call(a.art, e.tx, e.ty, 600, { at: 0.4 });
          const w = this.t.world.poke.food;
          const lines = w.came;
          this.note(fmt(lines[Math.floor(Math.random() * lines.length)], { animal: this.petName(id), fruit: w.names[e.art] ?? '' }));
        }
        return;
      }
      if (e.ate && t > e.ate + FETCH_EAT) this.settle(a, index);
    });
  }

  /** An animal is done with its fruit: it roams on from where it is. */
  protected settle(a: Animal, index: number) {
    const pos = this.animalAt(a, index);
    this.errands.delete(a.id);
    if (a.swim) return;
    const t = this.time;
    this.roams.set(a.id, { x: pos.x, y: pos.y, tx: pos.x, ty: pos.y, t0: t, dur: 0, until: t + 1 + Math.random() * 2, flip: pos.flip });
  }

  /** A shaken tree sometimes lets something fall: an apple, an acorn, a pine cone, a coconut. */
  protected shakeFruit(p: Poke) {
    const kinds = FRUIT[p.art];
    if (p.how !== 'shake' || !kinds || this.fruit.some((f) => f.tree === p.key) || Math.random() > FRUIT_CHANCE) return;
    // It lands in front of the tree, a little to one side, where you can see it and walk to it.
    const side = Math.random() < 0.5 ? -1 : 1;
    const x = p.x + side * (18 + Math.random() * 26);
    const y = p.y + 16 + Math.random() * 14;
    const top = Math.min(p.tall * 0.65, 100);
    this.fruit.push({ id: `fruit${++this.fruitCount}`, tree: p.key, art: kinds[Math.floor(Math.random() * kinds.length)], x, y, top: top + (y - p.y), t0: this.time + 0.15 });
    play('thud', { at: 0.15 + FRUIT_FALL, vol: 0.5, rate: 1.4 });
  }

  /** The line a poked thing says, one after the other. */
  protected pokeSay(p: Poke): string {
    const t = this.t.world.poke;
    const animal = p.animal ? (this.s.names[p.animal] ?? this.animalInfo(p.animal).name) : '';
    const flower = p.say?.startsWith('g-') ? t.things.flower : undefined;
    if (p.animal) {
      // Animals react at random: their own lines mixed with a few that suit any animal.
      const pool = [...(this.animalInfo(p.animal).pet ?? []), ...t.animal];
      const last = this.pokeLine.get(p.key);
      let n = Math.floor(Math.random() * pool.length);
      if (pool.length > 1 && n === last) n = (n + 1 + Math.floor(Math.random() * (pool.length - 1))) % pool.length;
      this.pokeLine.set(p.key, n);
      return fmt(pool[n], { animal, name: this.name });
    }
    const lines = (p.say && t.things[p.say]) || flower || t.other;
    const n = this.pokeLine.get(p.key) ?? 0;
    this.pokeLine.set(p.key, n + 1);
    return fmt(lines[n % lines.length], { animal, bin: p.bin ?? '', name: this.name });
  }

  /** How tall the thing is that belongs to an action. */
  /** Half the width of a picture that is drawn `h` tall (a little less: pictures have some air around them). */
  protected artWide(art: string, h: number): number | undefined {
    const img = this.imgs.get(art);
    return img?.naturalWidth ? ((h * img.naturalWidth) / img.naturalHeight) * 0.44 : undefined;
  }

  /**
   * How far a thing reaches to each side, for pointing at it. Most things are about a third as wide
   * as they are tall; a building, a stall or a ship says how wide it really is, so that a tap on its
   * corner counts just as much as one on its middle.
   */
  protected wideOf(a: Inter, tall: number): number {
    const guess = Math.min(58, Math.max(28, tall * 0.34));
    const set = a.wide ?? a.isle?.wide ?? a.poke?.wide;
    if (set !== undefined) return Math.max(guess, set);
    if (a.kind === 'shop') return 88;
    // Something to poke at is drawn from its own picture, so that says how wide it is.
    if (a.poke) return Math.max(guess, this.artWide(a.poke.art, a.poke.tall) ?? 0);
    if (a.kind === 'house') {
      const r = this.roomSpots().find((spot) => spot.key === a.id);
      return Math.max(guess, (r && this.artWide(r.art, r.h)) ?? 0);
    }
    return guess;
  }

  protected tallOf(a: Inter): number {
    const up = a.isle ? a.isle.tall : a.poke ? a.poke.tall : a.kind === 'house' ? (this.roomSpots().find((r) => r.key === a.id)?.h ?? TALL.house) : TALL[a.kind];
    if (a.kind !== 'greet' && a.kind !== 'feed') return up;
    // Over the animal and its "!", wherever it flies.
    const animal = this.g.animals.find((n) => n.id === a.animal);
    return animal ? animalH(animal) + 24 + (hovers(animal) ? 46 : 0) : up;
  }

  /** Island: the things of this island's jobs that can be used. `at` is the player, or the mouse pointing at them. */
  protected offers(offer: Offer, at: { x: number; y: number } = this.p) {
    const { x, y } = at;
    const s = this.s;
    M.LITTER.forEach((l) => !s.picked.includes(l.id) && offer('pick', l.x, l.y, 54, { id: l.id }));
    s.strays.forEach((l) => offer('pick', l.x, l.y, 54, { id: l.id }));
    if (s.carry?.kind === 'litter') M.BINS.forEach((b) => offer('throw', b.x, b.y, 58, { bin: b.id }));
    if (s.carry?.kind !== 'sapling' && s.spots.some((n) => n < PLANTED)) offer('take', M.NURSERY.x, M.NURSERY.y, 84, { wide: this.artWide('crate', SIZE.crate) });
    M.SPOTS.forEach(([sx, sy], i) => {
      const n = s.spots[i];
      if (n < WATERED) offer(n < HOLE ? 'dig' : n < PLANTED ? 'plant' : 'water', sx, sy, 52, { i });
    });
    if (this.fillNow()) offer('fill', M.FILL.x, M.FILL.y, 80);
    if (this.millsDone() < M.MILLS.length) offer('enter', M.SHED.x, M.SHED.y, 72, { wide: this.artWide('workshop', 170) });
    if (this.workshopOpen()) M.MILLS.forEach(([mx, my], i) => s.mills[i] < 1 && offer('build', mx, my, 62, { i }));
    if (!s.factoryOff) offer('lever', M.LEVER.x, M.LEVER.y, 72);
    // Sam is there for a chat (Oma Tine keeps the shop).
    M.NPCS.forEach((n) => n.id !== 'oma' && offer('talk', n.x, n.y, 62, { npc: n.id }));
  }

  /**
   * Island: the place the yellow arrow points at: always the next step of the job at hand.
   * With `wide` the goal is a whole group (the bins): the arrow only shows the way there.
   */
  protected target(): { x: number; y: number; h: number; wide?: boolean } | null {
    const s = this.s;
    const carry = s.carry;
    // Flower seeds may go anywhere: no arrow.
    if (carry?.kind === 'seed') return null;
    // Whatever is in your hands goes to its place first.
    if (carry?.kind === 'litter') return { x: (M.BINS[0].x + M.BINS[3].x) / 2, y: M.BINS[0].y, h: 110, wide: true };
    // An empty can goes to the pond first.
    if (this.fillNow()) return { ...M.FILL, h: 30 };
    if (carry?.kind === 'sapling' || carry?.kind === 'can' || carry?.kind === 'shovel') {
      const stage = carry.kind === 'sapling' ? HOLE : carry.kind === 'can' ? PLANTED : -1;
      const busy = this.spotToDo();
      const open = M.SPOTS.map(([x, y], i) => ({ x, y, i })).filter((p) => (stage < 0 ? s.spots[p.i] < HOLE : s.spots[p.i] === stage));
      const pt = open.find((p) => p.i === busy) ?? this.nearest(open);
      if (pt) return { x: pt.x, y: pt.y, h: 50 };
    }
    if (carry?.kind === 'kit') {
      const i = this.millToDo();
      if (i >= 0) return { x: M.MILLS[i][0], y: M.MILLS[i][1], h: 50 };
    }
    switch (this.quest()) {
      case 'litter': {
        const pt = this.nearest(M.LITTER.filter((l) => !s.picked.includes(l.id)));
        return pt && { x: pt.x, y: pt.y, h: 56 };
      }
      case 'trees': {
        if (!s.tools) {
          const sam = M.NPCS.find((n) => n.id === 'sam')!;
          return { x: sam.x, y: sam.y, h: 84 };
        }
        const i = this.spotToDo();
        if (i < 0) return null;
        const n = s.spots[i];
        // The right thing for the next step: the shovel, a little tree, or the watering can.
        const lying = (kind: 'shovel' | 'can') => this.droppedHere().find((d) => d.carry.kind === kind);
        if (n === HOLE) return { ...M.NURSERY, h: 84 };
        const tool = lying(n === PLANTED ? 'can' : 'shovel');
        if (tool) return { x: tool.x, y: tool.y, h: 40 };
        return { x: M.SPOTS[i][0], y: M.SPOTS[i][1], h: 44 };
      }
      case 'wind':
        // A windmill that is still going up needs no arrow; otherwise: off to the workshop.
        return this.later.length ? null : { ...M.SHED, h: 170 };
      case 'factory':
        return { ...M.LEVER, h: 110 };
      default:
        return null;
    }
  }

  /** Whether this island shows the see-through hand (World.tsx, GhostHand): Kanjereiland, and islands that say so. */
  protected showsHow(): boolean {
    return this.isleIndex === 0 && this.constructor === Engine;
  }

  /**
   * The see-through hand that shows the next move, in screen points of the canvas: with something in your
   * hands it carries that from you to where it goes (litter: to its own bin); with empty hands it taps the
   * thing the arrow points at (a tap walks there and uses it). Only while you stand still and nothing else
   * is going on. `key`: the job, its step and what is held, so each kind of move is shown once (World.tsx).
   */
  demo(): { key: string; from: { x: number; y: number }; to: { x: number; y: number }; art?: string } | null {
    const s = this.s;
    if (!this.showsHow() || !s.started || this.paused || this.dialog || this.p.moving || this.goal || this.joy) return null;
    const t = this.target();
    if (!t) return null;
    const carry = s.carry;
    let goal = { x: t.x, y: t.y - Math.min(t.h, 120) / 2 };
    if (carry?.kind === 'litter') {
      const bin = M.BINS.find((b) => b.id === BIN_OF[litterItem(carry)]);
      if (!bin) return null;
      goal = { x: bin.x, y: bin.y - SIZE.bin / 2 };
    } else if (t.wide) return null;
    const r = this.canvas.getBoundingClientRect();
    const screen = (p: { x: number; y: number }) => ({ x: r.left + (p.x - this.cam.x) * this.zoom, y: r.top + (p.y - this.cam.y) * this.zoom });
    const to = screen(goal);
    if (to.x < r.left + 20 || to.x > r.right - 20 || to.y < r.top + 20 || to.y > r.bottom - 20) return null;
    const art = carry ? this.heldArt(carry) : undefined;
    // Nothing to carry over when the thing in your hands is used right where you stand.
    const from = carry ? screen({ x: this.p.x, y: this.p.y - 60 }) : to;
    if (carry && Math.hypot(to.x - from.x, to.y - from.y) < 40) return null;
    // Once for every step of the job (a job of several steps shows each of them once).
    const job = this.job();
    const step = job.steps.filter((st) => st.done).length;
    return { key: `${job.jobKey}|${step}|${!carry ? 'tap' : carry.kind === 'litter' ? 'litter' : art}`, from, to, art };
  }

  /**
   * Island: what Bo has to say about the job at hand, as a tip that floats above the place the arrow
   * points at while the player simply plays on: nothing stops, nothing to tap away. A job is explained
   * like this as long as nothing of it has been done. Its pages turn by themselves; after the last one
   * the tip only stays above the goal itself. With `keep` (the very first steps of the game) it stays
   * in sight, wherever the goal is, until the step is done.
   */
  protected tip(): { key: string; pages: readonly string[]; keep?: boolean } | null {
    const s = this.s;
    const q = this.quest();
    const intro = this.t.world.questIntro;
    if (q === 'done') return null;
    if (q === 'litter') {
      if (s.sorted.length > 0) return null;
      if (s.carry?.kind === 'litter') return { key: 'litter.bring', pages: [intro.litter[1]], keep: true };
      return !s.carry && s.picked.length === 0 ? { key: 'litter.pick', pages: [intro.litter[0]], keep: true } : null;
    }
    const fresh =
      q === 'trees' ? !s.tools
      : q === 'wind' ? this.millsDone() === 0 && s.carry?.kind !== 'kit' && this.later.length === 0
      : s.lever === 0;
    return fresh ? { key: q, pages: intro[q] } : null;
  }

  /** Island: whether a tip has been up from start to end before, and remembering that it has. */
  protected tipHeard(key: string): boolean {
    return this.s.told === key;
  }

  protected tipTold(key: string) {
    this.s.told = key;
    this.save();
  }

  /** The tip in sight, one frame: its pages turn by themselves, each with time enough to read it. */
  protected showTip(t: number) {
    const s = this.s;
    const quiet = !s.started || this.dialog !== null || this.finished || this.paused || this.voyage !== null;
    const tip = quiet ? null : this.tip();
    this.tipBox = null;
    if ((tip?.key ?? null) !== this.tipKey) {
      this.tipKey = tip?.key ?? null;
      // One that was heard before only comes back as its last page, above the goal.
      this.tipPage = tip && this.tipHeard(tip.key) ? tip.pages.length - 1 : 0;
      this.tipAt = t;
      this.tipRead = 0;
      this.tipSpot = null;
      if (tip && this.tipPage === 0) this.babble('bo');
    }
    if (!tip) return;
    const goal = this.target();
    // Right next to the goal its own button says what to do, and needs the room.
    const a = this.near && keyOf(this.near) === this.offered ? this.near : null;
    if (a && goal && dist(a.x, a.y, goal.x, goal.y) < (goal.wide ? 200 : 90)) return;
    const heard = !tip.keep && this.tipHeard(tip.key);
    // Told already: it only hangs on above the place it was about.
    if (heard && !(goal && this.tipSpot && dist(goal.x, goal.y, this.tipSpot.x, this.tipSpot.y) < 60)) return;
    const page = Math.min(this.tipPage, tip.pages.length - 1);
    const text = fmt(tip.pages[page], { name: this.name });
    if (!this.drawTip(text, goal, t - this.tipAt, !heard, tip.pages.length > 1 ? [page, tip.pages.length] : null)) return;
    if (tip.keep) return;
    // Only time in sight counts, so a page is never missed behind a conversation or a button.
    this.tipRead += Math.min(0.1, Math.max(0, t - this.tipSeen));
    this.tipSeen = t;
    if (this.tipRead < this.readTime(text) + 1) return;
    if (page + 1 < tip.pages.length) this.turnTip(page + 1, t);
    else if (!heard) {
      this.tipSpot = goal && { x: goal.x, y: goal.y };
      this.tipTold(tip.key);
    }
  }

  protected turnTip(page: number, t: number) {
    this.tipPage = page;
    this.tipAt = t;
    this.tipRead = 0;
    this.babble('bo');
  }

  // ---------- input ----------

  protected releaseInput() {
    this.joy = null;
    this.goal = null;
    this.want = null;
    this.keys.clear();
  }

  /** Whether the player can stand at a place: on the island and clear of everything they bump into, with `room` to spare. */
  protected standable(x: number, y: number, room: number, solids: Circle[] = this.solids()): boolean {
    return this.walkable(x, y) && !solids.some((c) => dist(x, y, c.x, c.y) < c.r + BODY + room);
  }

  /**
   * A way to walk to (tx, ty) around everything that stands in between: the corners to pass, in order
   * (none when the way is clear). When the place itself cannot be stood on (a thing you bump into,
   * the sea), it leads as near to it as the player can get.
   */
  /** How fast the player goes, in world units per second (faster on a bike, see IsleEngine). */
  protected speed(): number {
    return SPEED;
  }

  /** How quickly the player's speed follows the controls (per second); 0: at once, as on foot. */
  protected inertia(): number {
    return 0;
  }

  /** The picture of what the player rides on, if anything (a bike). */
  protected riding(): string | null {
    return null;
  }

  /** Just before the big button does something: an island can get the player off a bike first. */
  protected beforeAction(_a: Inter) {}

  private riseList?: (Rise & { colour: [string, string]; shade?: [string, string] })[];

  /** The raised ground of this island: patches with a `rise` (terps, mounds) and the snow hills. See rise.ts. */
  protected rises(): (Rise & { colour: [string, string]; shade?: [string, string] })[] {
    return (this.riseList ??= [
      ...(this.g.patches.filter((p) => p.rise) as (Rise & { colour: [string, string] })[]),
      ...(this.g.relief ? hillRises(this.g.relief) : []),
    ]);
  }

  /** Long raised ground (a dike): the island draws it itself, with drawRidge. See rise.ts. */
  protected ridges(): Ridge[] {
    return [];
  }

  /** How much higher than the plain grass the ground stands at (x, y): what stands there is drawn this much higher. */
  protected groundLift(x: number, y: number): number {
    const rises = this.rises();
    let up = rises.length ? liftAt(rises, x, y) : 0;
    for (const r of this.ridges()) up = Math.max(up, ridgeLift(r, x, y));
    const gl = this.g.relief?.glacier;
    if (gl?.high) up = Math.max(up, glacierLift(gl, x, y));
    return up;
  }

  /** Where on the ground a point lies that is seen at (x, y): on raised ground that is further down the map. */
  protected groundSeen(x: number, y: number): number {
    const most = Math.max(0, this.g.relief?.glacier?.high ?? 0, ...this.rises().map((r) => r.rise), ...this.ridges().map((r) => r.most));
    return groundUnder((gx, gy) => this.groundLift(gx, gy), most, x, y);
  }

  /** A drawing of something whose feet are at (x, y), raised to the height of the ground there. */
  protected lifted(x: number, y: number, draw: () => void): () => void {
    const up = this.groundLift(x, y);
    if (!up) return draw;
    return () => {
      this.ctx.save();
      this.ctx.translate(0, -up);
      draw();
      this.ctx.restore();
    };
  }

  /** How high the player is off the ground beyond the usual little hops: jumping from one ice floe to the next. */
  protected playerLift(): number {
    return 0;
  }

  /** How much more than usual it costs to walk over a place: 0 for plain ground. See IsleEngine. */
  protected stepCost(_x: number, _y: number): number {
    return 0;
  }

  protected route(tx: number, ty: number): [number, number][] {
    const C = 20; // the island as squares of this size
    const W = Math.ceil(this.g.w / C);
    const H = Math.ceil(this.g.h / C);
    const p = this.p;
    const solids = this.solids();
    const free = (x: number, y: number, room: number) => this.standable(x, y, room, solids);
    /** Nothing in the way on the straight line between two places, with some room on both sides of it. */
    const clear = (ax: number, ay: number, bx: number, by: number) => {
      const len = dist(ax, ay, bx, by);
      const n = Math.ceil(len / 8);
      const sx = (-(by - ay) / (len || 1)) * 8;
      const sy = ((bx - ax) / (len || 1)) * 8;
      const from = this.stepCost(ax, ay);
      for (let k = 1; k < n; k++) {
        const x = ax + ((bx - ax) * k) / n;
        const y = ay + ((by - ay) * k) / n;
        if (!free(x, y, -1) || !free(x + sx, y + sy, -1) || !free(x - sx, y - sy, -1)) return false;
        // Not straight over ground that costs extra (a street away from a crossing).
        if (this.stepCost(x, y) > from) return false;
      }
      return true;
    };
    if (free(tx, ty, -1) && clear(p.x, p.y, tx, ty)) return [];

    const mid = (k: number): [number, number] => [(k % W) * C + C / 2, Math.floor(k / W) * C + C / 2];
    const far = (k: number) => dist(...mid(k), tx, ty);
    const start = Math.min(H - 1, Math.max(0, Math.floor(p.y / C))) * W + Math.min(W - 1, Math.max(0, Math.floor(p.x / C)));
    // A square counts when there is ground all round its middle too (`M`): otherwise a way over a narrow bridge
    // runs along its very edge, one step slips off into the water, and the player is stuck at the end of the
    // bridge. Only when that finds no way at all (standing in a nook by the water) do edge squares count.
    const search = (M: number) => {
      const state = new Uint8Array(W * H); // per square: 0 not looked at yet, 1 free to stand on, 2 not
      const ground = (x: number, y: number) => this.walkable(x - M, y) && this.walkable(x + M, y) && this.walkable(x, y - M) && this.walkable(x, y + M);
      const open = (i: number, j: number) => {
        if (i < 0 || j < 0 || i >= W || j >= H) return false;
        const k = j * W + i;
        if (!state[k]) state[k] = free(...mid(k), 3) && (!M || ground(...mid(k))) ? 1 : 2;
        return state[k] === 1;
      };
      state[start] = 1;

      // A thing stands on its own place: getting to the nearest free square beside it is as good as it gets.
      const ti = Math.floor(tx / C);
      const tj = Math.floor(ty / C);
      let enough = C * 0.75;
      if (!open(ti, tj)) {
        let beside = Infinity;
        for (let j = tj - 5; j <= tj + 5; j++) for (let i = ti - 5; i <= ti + 5; i++) if (open(i, j)) beside = Math.min(beside, far(j * W + i));
        // No free square anywhere near (far out at sea): then the nearest one the search can find will do.
        enough = beside === Infinity ? 0 : beside + 1;
      }

      // The shortest way over the free squares (A*), from where the player stands.
      const cost = new Float32Array(W * H).fill(Infinity);
      const score = new Float32Array(W * H);
      const from = new Int32Array(W * H).fill(-1);
      const done = new Uint8Array(W * H);
      const queue = [start];
      cost[start] = 0;
      score[start] = far(start);
      let end = start;
      while (queue.length) {
        let q = 0;
        for (let n = 1; n < queue.length; n++) if (score[queue[n]] < score[queue[q]]) q = n;
        const k = queue[q];
        queue[q] = queue[queue.length - 1];
        queue.pop();
        if (done[k]) continue;
        done[k] = 1;
        if (far(k) < far(end)) end = k;
        if (far(k) <= enough) break;
        const i = k % W;
        const j = (k - i) / W;
        for (let dj = -1; dj <= 1; dj++) {
          for (let di = -1; di <= 1; di++) {
            if ((!di && !dj) || !open(i + di, j + dj)) continue;
            // Not diagonally past a corner.
            if (di && dj && (!open(i + di, j) || !open(i, j + dj))) continue;
            const next = (j + dj) * W + i + di;
            const c = cost[k] + (di && dj ? 1.414 : 1) * C * (1 + this.stepCost(...mid(next)));
            if (c >= cost[next]) continue;
            cost[next] = c;
            score[next] = c + far(next);
            from[next] = k;
            queue.push(next);
          }
        }
      }
      return { end, from };
    };
    let { end, from } = search(8);
    if (end === start) ({ end, from } = search(0));

    const squares: [number, number][] = [];
    for (let k = end; k !== start && k >= 0; k = from[k]) squares.unshift(mid(k));
    // Keep only the corners: skip ahead to the furthest square that can be walked to in a straight line.
    const way: [number, number][] = [];
    let at: [number, number] = [p.x, p.y];
    for (let n = 0; n < squares.length; n++) {
      let next = n;
      for (let m = squares.length - 1; m > n; m--) {
        if (clear(at[0], at[1], squares[m][0], squares[m][1])) {
          next = m;
          break;
        }
      }
      at = squares[next];
      way.push(at);
      n = next;
    }
    // The last corner is not needed when the place itself is in plain sight from the one before.
    const before = way[way.length - 2] ?? [p.x, p.y];
    if (way.length && free(tx, ty, -1) && clear(before[0], before[1], tx, ty)) way.pop();
    return way;
  }

  /**
   * Holding down to walk in a direction: when something stands right in front, go around it the way a
   * tap would, toward a place a little further along that direction. Returns the direction to walk in.
   */
  protected steer(ux: number, uy: number): [number, number] {
    /** How far the way round may go back against the stick, at most. */
    const BACK = 90;
    const p = this.p;
    const solids = this.solids();
    const open = (d: number) => {
      for (let s = 8; s <= d; s += 8) if (!this.standable(p.x + ux * s, p.y + uy * s, -1, solids)) return false;
      return true;
    };
    const ang = Math.atan2(uy, ux);
    let w = this.joyWay;
    if (w) {
      while (w.path.length && dist(p.x, p.y, w.path[0][0], w.path[0][1]) < 8) w.path.shift();
      const turned = Math.abs(Math.atan2(Math.sin(ang - w.ang), Math.cos(ang - w.ang)));
      // A new look when the stick turns, the way is walked, the player stands still against something, or
      // now and then (in case it got stuck).
      const blocked = this.restFor > 0.25 && this.time - w.at > 0.3;
      if (turned > 0.45 || !w.path.length || blocked || this.time - w.at > (w.path.length ? 1.2 : 0.5)) w = null;
    }
    // Nothing in the way for a good stretch, and no way round being walked: straight on. (A way round is
    // walked to its end: halfway round a post the way ahead may look clear, but it leads back into the water.)
    if (!w && open(100)) {
      this.joyWay = null;
      return [ux, uy];
    }
    if (!w) {
      w = { ang, at: this.time, path: [] };
      // Places ahead to walk to: straight on first, then a little to either side, then further to the side.
      // A place in the water or in a thing does not count, so the one beside it (over the bridge, round the
      // fence) gets its turn. The best is the one that gets the player furthest along the stick for the way walked.
      let best = 0;
      for (const turn of [0, 0.35, -0.35, 0.7, -0.7]) {
        const cx = Math.cos(ang + turn);
        const cy = Math.sin(ang + turn);
        for (const far of [220, 150, 90]) {
          const tx = p.x + cx * far;
          const ty = p.y + cy * far;
          if (!this.standable(tx, ty, 0, solids)) continue;
          const path: [number, number][] = [...this.route(tx, ty), [tx, ty]];
          let len = 0;
          let at: [number, number] = [p.x, p.y];
          for (const q of path) {
            len += dist(at[0], at[1], q[0], q[1]);
            at = q;
          }
          // A long way back round is not what the player means (a bridge a little to the side is fine), and nor
          // is one that first goes far back against the stick (a step back round a post is fine).
          if (len > far * 2.5 + 150) continue;
          if (path.some(([qx, qy]) => (qx - p.x) * ux + (qy - p.y) * uy < -BACK)) continue;
          const gain = ((tx - p.x) * ux + (ty - p.y) * uy) / (len || 1);
          if (gain > best) {
            best = gain;
            w.path = path;
          }
          break;
        }
        // Straight on and easy (hardly longer than a straight line): no need to look to the sides.
        if (best > 0.8) break;
      }
      this.joyWay = w;
    }
    const next = w.path[0];
    if (!next) return [ux, uy];
    const d = dist(p.x, p.y, next[0], next[1]) || 1;
    const vx = (next[0] - p.x) / d;
    const vy = (next[1] - p.y) / d;
    // The way never goes more than BACK against the stick (see above), so it may be followed even where it
    // turns right round for a moment.
    return [vx, vy];
  }

  /** From a place on the canvas to a place in the world. */
  protected toWorld(x: number, y: number): { x: number; y: number } {
    return { x: this.cam.x + x / this.zoom, y: this.cam.y + y / this.zoom };
  }

  protected onDown = (e: PointerEvent) => {
    // A finger has no place to hover: forget where the mouse was.
    this.mouse = e.pointerType === 'touch' ? null : { x: e.offsetX, y: e.offsetY };
    if (this.joy || !this.s.started || this.paused || !this.walkAway()) return;
    // A tap on Bo's tip turns its page (after the last one it starts again).
    const b = this.tipBox;
    if (b && b.pages > 1 && e.offsetX > b.x && e.offsetX < b.x + b.w && e.offsetY > b.y && e.offsetY < b.y + b.h) {
      play('tap');
      this.turnTip((this.tipPage + 1) % b.pages, this.time);
      return;
    }
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      // Not every pointer can be captured; walking still works without it.
    }
    this.joy = { id: e.pointerId, ox: e.offsetX, oy: e.offsetY, x: e.offsetX, y: e.offsetY, t0: this.time, moved: false };
    // Keep walking where you were going while the finger is down: a tap only changes the way when it is
    // let go, and a drag takes over once it moves (see onMove). Stopping at every press feels sluggish.
    this.joyWay = null;
  };

  protected onLeave = () => {
    this.mouse = null;
  };

  protected onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'touch') this.mouse = { x: e.offsetX, y: e.offsetY };
    const j = this.joy;
    if (!j || j.id !== e.pointerId) return;
    j.x = e.offsetX;
    j.y = e.offsetY;
    if (!j.moved && Math.hypot(j.x - j.ox, j.y - j.oy) > 10) {
      j.moved = true;
      // A drag: the stick steers now, not the place you tapped before.
      this.goal = null;
      this.want = null;
    }
  };

  protected onUp = (e: PointerEvent) => {
    const j = this.joy;
    if (!j || j.id !== e.pointerId) return;
    this.joy = null;
    // A short tap means: walk to that place.
    if (!j.moved && this.time - j.t0 < 0.35) {
      const at = this.toWorld(j.ox, j.oy);
      // A click or tap on a thing itself: walk up to it and use it.
      const thing = this.findHover(at.x, at.y, e.pointerType === 'touch' ? 1.3 : 1);
      const stand = thing && this.standFor(thing);
      // A tap on raised ground means the place on it that is drawn there, which lies further down the map.
      const ground = { x: at.x, y: this.groundSeen(at.x, at.y) };
      const to = stand ? { x: stand[0], y: stand[1] } : thing ? { x: thing.x, y: thing.y } : ground;
      const path = this.route(to.x, to.y);
      // A place nobody can stand on (the sea, the pond): go as near as the way leads and stop there.
      const last = thing || this.standable(to.x, to.y, -1) ? undefined : path.pop();
      if (last) [to.x, to.y] = last;
      const tall = thing ? this.tallOf(thing) : undefined;
      const half = thing && tall !== undefined ? this.wideOf(thing, tall) : 0;
      this.goal = { ...to, stuck: 0, path, tries: 0, tall, wide: half > 58 ? half : undefined, zone: thing?.isle?.zone, pic: (thing && this.pointPic(thing)) || undefined, person: thing && this.isPerson(thing) ? { x: thing.x, y: thing.y } : undefined };
      this.want = thing ? keyOf(thing) : null;
      if (!thing) this.tapGround(ground.x, ground.y);
    } else if (!j.moved) {
      // Held down without moving: that means stop.
      this.goal = null;
      this.want = null;
    }
  };

  /**
   * Where to stand to use a thing that was clicked, when that is not the thing itself (something you can
   * only reach from one side, like a cart you take things from at the front). Null: walk to the thing.
   */
  protected standFor(_a: Inter): [number, number] | null {
    return null;
  }

  /** A tap on the ground, not on a thing: an island can answer it (hard earth, deep water, ...). */
  protected tapGround(_x: number, _y: number): void {}

  protected onKeyDown = (e: KeyboardEvent) => {
    // Typing your name must not walk the character around.
    if (e.target instanceof HTMLInputElement) return;
    if (e.key === ' ' || e.key === 'Enter') {
      if (e.target instanceof HTMLButtonElement) return;
      e.preventDefault();
      if (!e.repeat) this.action();
      return;
    }
    if (e.key.toLowerCase() === 'b' && !e.repeat) return this.ring();
    if (e.key.toLowerCase() === 'q' && !e.repeat) return this.drop();
    if (e.key.startsWith('Arrow') || 'wasd'.includes(e.key.toLowerCase())) {
      if (e.key.startsWith('Arrow')) e.preventDefault();
      // A fresh press, not a key still held down from before the conversation began.
      if (!e.repeat && this.s.started && !this.paused) this.walkAway();
      this.keys.add(e.key.toLowerCase());
    }
  };

  protected onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.key.toLowerCase());
  };

  protected onBlur = () => this.releaseInput();

  protected resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = this.canvas.getBoundingClientRect();
    this.vw = Math.max(1, rect.width);
    this.vh = Math.max(1, rect.height);
    this.canvas.width = Math.round(this.vw * dpr);
    this.canvas.height = Math.round(this.vh * dpr);
    // The world grows with the screen: a phone and a big monitor show about the same piece of island.
    this.baseZoom = Math.min(2.2, Math.max(0.8, Math.min(this.vw, this.vh) / 470));
    this.zoom = this.baseZoom * ZOOMS[this.zoomStep];
  }

  /** The player zooms in (+1) or out (-1); the view glides there. */
  zoomBy(dir: 1 | -1) {
    const step = Math.min(ZOOMS.length - 1, Math.max(0, this.zoomStep + dir));
    if (step === this.zoomStep) return;
    this.zoomStep = step;
    try {
      localStorage.setItem(ZOOM_KEY, String(step));
    } catch {
      /* private mode: the zoom is just not kept */
    }
  }

  /** Whether there is room to zoom further in and out. */
  zoomRoom() {
    return { in: this.zoomStep < ZOOMS.length - 1, out: this.zoomStep > 0 };
  }

  protected onWheel = (e: WheelEvent) => {
    e.preventDefault();
    // A trackpad sends many small steps, a mouse wheel a few big ones: zoom once per notch.
    this.wheel += e.deltaY * (e.deltaMode === 1 ? 40 : 1);
    if (Math.abs(this.wheel) < 60) return;
    this.zoomBy(this.wheel < 0 ? 1 : -1);
    this.wheel = 0;
  };

  // ---------- loop ----------

  protected frame = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    this.time += dt;
    this.update(dt);
    this.draw();
    this.emit();
    this.raf = requestAnimationFrame(this.frame);
  };

  /** Where the boat is right now: at the pier, or some way out at sea during a trip. */
  protected boatNow(): { x: number; y: number; riding: boolean } {
    const { x, y } = this.g.boat;
    const v = this.voyage;
    if (!v) return { x, y, riding: false };
    const since = this.time - v.t0;
    const ease = (q: number) => q * q * (3 - 2 * q);
    // Out: 0.45 s to hop on (or a bit longer to poof on), then the boat sails off. In: the boat sails in, then 0.45 s to hop off.
    const hop = v.poof ? POOF_HOP : HOP;
    const away = v.kind === 'out' ? ease(Math.min(1, Math.max(0, (since - hop) / SAIL))) : 1 - ease(Math.min(1, since / SAIL));
    const riding = v.kind === 'out' ? since >= hop : since < SAIL;
    return { x: x + away * 360, y: y + away * 240, riding };
  }

  /** A trip by boat moves the player along; nothing else can be done meanwhile. */
  protected sailOn() {
    const v = this.voyage;
    if (!v) return;
    const p = this.p;
    const since = this.time - v.t0;
    const boat = this.boatNow();
    const seat = { x: boat.x + BOAT_SEAT.x, y: boat.y + BOAT_SEAT.y };
    const pier = this.g.pier;
    const quay = { x: pier.x + pier.w / 2, y: pier.y + pier.h - 46 };
    p.moving = false;
    if (v.kind === 'out') {
      const hop = v.poof ? POOF_HOP : HOP;
      if (v.poof) {
        // Hidden in the puff, then over to the boat at once (the view glides after), and poof: on board.
        if (since >= 0.15) {
          p.x = seat.x;
          p.y = seat.y;
        }
        if (since >= hop && v.poof === 'far') {
          v.poof = 'aboard';
          poofIn(this.look);
          play('poof');
        }
      } else {
        const q = Math.min(1, since / HOP);
        p.x = v.from.x + (seat.x - v.from.x) * q;
        p.y = v.from.y + (seat.y - v.from.y) * q;
      }
      p.facing = 'side';
      p.flip = false;
      if (since >= hop + SAIL && v.done) {
        const done = v.done;
        v.done = undefined;
        done();
      }
      return;
    }
    if (since < SAIL) {
      p.x = seat.x;
      p.y = seat.y;
      p.facing = 'side';
      p.flip = true;
      this.hopAt = v.t0 + SAIL;
      return;
    }
    const q = Math.min(1, (since - SAIL) / HOP);
    p.x = seat.x + (quay.x - seat.x) * q;
    p.y = seat.y + (quay.y - seat.y) * q;
    if (q >= 1) {
      p.facing = 'up';
      this.voyage = null;
      play('step-wood');
      const then = this.landed;
      this.landed = null;
      then?.();
      this.save();
    }
  }

  /** Changes the weather now and then; how healthy the island is decides what comes more often. */
  protected weatherStep(dt: number) {
    this.wxWait -= dt;
    if (this.wx && this.wxWait > 0) return;
    const next = pickWeather(this.g.theme.weather ?? WX_DEFAULT, this.health() / 100, this.wx);
    if (next === this.wx) {
      this.wxWait = lasts();
      this.wxJob = false;
    } else this.setWeather(next, this.wx !== null, false);
  }

  /** A job is done: smog or a heat wave that is hanging over the island starts to clear right away. */
  protected clearAir() {
    if (this.wx === 'smog' || this.wx === 'heat') this.wxWait = 0;
  }

  /**
   * Switches to another weather: fading over from the one before, or at once (`fade` false). `job`: a job
   * (or the debug box) chose it, so the child cannot tap it away until the sky changes it by itself again.
   */
  setWeather(kind: Wx, fade = true, job = true) {
    this.wxPrev = fade ? this.wx : null;
    this.wx = kind;
    this.wxAt = fade ? this.time : -99;
    this.wxWait = lasts();
    this.wxJob = job;
  }

  /**
   * Tapping the weather badge: other weather, picked at random from what this island gets, and a word
   * about it. Weather a job needs stays; then the badge only tells about it. Returns whether it changed.
   */
  weatherTap(): boolean {
    if (!this.wx) return false;
    const change = !this.wxJob;
    if (change) this.setWeather(pickWeather(this.g.theme.weather ?? WX_DEFAULT, this.health() / 100, this.wx, true), true, false);
    const w = this.t.world.weather[this.wx];
    this.deed('weather', true);
    this.note(change ? `${w.name}! ${w.tip}` : `${w.name}! ${this.t.world.weatherStays}`);
    this.toast!.until = this.time + 4.5;
    return change;
  }

  protected update(dt: number) {
    const p = this.p;
    this.weatherStep(dt);
    if (!this.paused) this.growFlowers(dt);
    this.sailOn();
    const frozen = !this.s.started || this.dialog !== null || this.paused || this.finished || this.voyage !== null;
    if (!frozen) this.gust(dt);
    if (!frozen) this.stroll(dt);
    let dx = 0;
    let dy = 0;

    if (!frozen) {
      const k = this.keys;
      if (k.has('arrowleft') || k.has('a')) dx -= 1;
      if (k.has('arrowright') || k.has('d')) dx += 1;
      if (k.has('arrowup') || k.has('w')) dy -= 1;
      if (k.has('arrowdown') || k.has('s')) dy += 1;
      if (dx || dy) this.goal = null;

      const j = this.joy;
      if (j && j.moved) {
        const jx = j.x - j.ox;
        const jy = j.y - j.oy;
        const len = Math.hypot(jx, jy);
        const power = Math.min(1, len / 44);
        const [ux, uy] = this.steer(jx / len, jy / len);
        dx = ux * power;
        dy = uy * power;
      } else if (this.goal && !dx && !dy) {
        const g = this.goal;
        // Corner by corner around whatever stands in between, then straight to the place itself.
        while (g.path.length && dist(p.x, p.y, g.path[0][0], g.path[0][1]) < Math.max(6, this.speed() * dt)) g.path.shift();
        // Held up on the way (not by the thing we are going to itself): look for another way, a few times.
        if (g.stuck > 0.35 && g.tries < 3 && (g.path.length || dist(p.x, p.y, g.x, g.y) > 90 || this.standable(g.x, g.y, -1))) {
          g.tries += 1;
          g.stuck = 0;
          g.path = this.route(g.x, g.y);
        }
        const [ax, ay] = g.path[0] ?? [g.x, g.y];
        const len = dist(p.x, p.y, ax, ay);
        if ((!g.path.length && len < 8) || g.stuck > 0.35) this.goal = null;
        else {
          dx = (ax - p.x) / len;
          dy = (ay - p.y) / len;
        }
      }
    }

    // Where the player wants to go and how fast. On a bike (`inertia`) the speed builds up and runs out
    // smoothly instead of all at once.
    const len = Math.hypot(dx, dy);
    const speed = this.speed();
    const scale = len > 1 ? 1 / len : 1;
    let vx = len > 0.08 ? dx * scale * speed : 0;
    let vy = len > 0.08 ? dy * scale * speed : 0;
    const inertia = frozen ? 0 : this.inertia();
    if (inertia > 0) {
      const k = 1 - Math.exp(-dt * (len > 0.08 ? inertia : inertia * 1.4));
      this.vel.x += (vx - this.vel.x) * k;
      this.vel.y += (vy - this.vel.y) * k;
      if (len <= 0.08 && Math.hypot(this.vel.x, this.vel.y) < 12) this.vel = { x: 0, y: 0 };
      vx = this.vel.x;
      vy = this.vel.y;
    } else {
      this.vel = { x: vx, y: vy };
    }
    const v = Math.hypot(vx, vy);
    if (v > 4) {
      const fromX = p.x;
      const fromY = p.y;
      this.move(vx * dt, vy * dt);
      const went = dist(fromX, fromY, p.x, p.y);
      // Ran into something: the speed is gone.
      if (went < v * dt * 0.3) this.vel = { x: this.vel.x * 0.4, y: this.vel.y * 0.4 };
      if (this.goal) this.goal.stuck = went < speed * dt * 0.3 ? this.goal.stuck + dt : 0;
      if (Math.abs(vx) > Math.abs(vy) * 0.8) {
        p.facing = 'side';
        p.flip = vx < 0;
      } else {
        p.facing = vy > 0 ? 'down' : 'up';
      }
      // Which way the player goes, turning smoothly (the bike is drawn by it).
      const want = Math.atan2(vy, vx);
      let turn = want - this.heading;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      this.heading += turn * Math.min(1, dt * 9);
      p.phase += dt * 11 * Math.min(1, v / SPEED);
      this.rideDist += v * dt;
      p.moving = true;
      this.restFor = went < speed * dt * 0.3 ? this.restFor + dt : 0;
    } else {
      p.moving = false;
      this.restFor += dt;
    }
    p.time = this.time;
    this.moveSound();
    if (!frozen) this.chorus(dt);
    this.healthChime();

    this.shown += (this.health() - this.shown) * (1 - Math.exp(-1.2 * dt));
    this.near = frozen ? null : this.findNear();
    const nearKey = this.near ? keyOf(this.near) : null;
    // A button stays while you are by its thing; a new one only comes up once you stop there.
    if (nearKey !== this.offered) this.offered = nearKey && this.restFor > REST ? nearKey : null;
    if (this.want) {
      if (this.near && keyOf(this.near) === this.want) {
        // Arrived at the thing that was clicked.
        this.want = null;
        this.goal = null;
        this.action();
      } else if (!this.goal) {
        this.want = null;
      }
    }

    // Camera
    const zoomTo = this.baseZoom * ZOOMS[this.zoomStep];
    this.zoom = Math.abs(zoomTo - this.zoom) < 0.002 ? zoomTo : this.zoom + (zoomTo - this.zoom) * Math.min(1, dt * 9);
    const viewW = this.vw / this.zoom;
    const viewH = this.vh / this.zoom;
    const clamp = (v: number, view: number, world: number) =>
      view >= world ? (world - view) / 2 : Math.min(world - view, Math.max(0, v));
    // Poofing into the boat from far away: the view glides from where you vanished to the boat.
    let focus = { x: p.x, y: p.y };
    const trip = this.voyage;
    if (trip?.kind === 'out' && trip.poof) {
      const q = Math.min(1, Math.max(0, (this.time - trip.t0 - 0.15) / (POOF_HOP - 0.25)));
      const e = q * q * (3 - 2 * q);
      focus = { x: trip.from.x + (p.x - trip.from.x) * e, y: trip.from.y + (p.y - trip.from.y) * e };
    }
    this.cam.x = clamp(focus.x - viewW / 2, viewW, this.g.w);
    this.cam.y = clamp(focus.y - 20 - viewH / 2, viewH, this.g.h);

    // What the mouse points at (the world moves under it while the player walks).
    const m = this.mouse;
    const pointing = m && !frozen && !this.joy?.moved ? this.toWorld(m.x, m.y) : null;
    this.hover = pointing && this.findHover(pointing.x, pointing.y);
    this.hoverWalk = pointing !== null && !this.hover && this.walkable(pointing.x, pointing.y);

    this.ambient(dt);
    this.puffs.forEach((f) => {
      f.age += dt;
      f.y -= 30 * dt;
      f.x += f.vx * dt;
    });
    this.puffs = this.puffs.filter((f) => f.age < 5);

    this.sparks.forEach((k) => {
      k.age += dt;
      k.x += k.vx * dt;
      k.y += k.vy * dt;
      k.vy += 260 * dt;
    });
    this.sparks = this.sparks.filter((k) => k.age < k.life);

    this.flights = this.flights.filter((f) => {
      if (this.time < f.t0 + f.dur) return true;
      f.done?.();
      return false;
    });
    this.pluses = this.pluses.filter((plus) => this.time < plus.t0 + 1.3);
    const due = this.later.filter((job) => job.at <= this.time);
    this.later = this.later.filter((job) => job.at > this.time);
    due.forEach((job) => job.run());
    this.fetchFruit();
    this.roam();
    this.leverShown += (this.leverNow() - this.leverShown) * (1 - Math.exp(-10 * dt));

    const anim = this.anim;
    if (anim) {
      if (anim.kind === 'dip' && anim.at) this.stepDip(anim);
      if (this.time >= anim.t0 + anim.dur) {
        this.anim = null;
        anim.done?.();
      }
    }

    // An animal that comes back is a little party: announce it, one at a time.
    for (const a of this.g.animals) {
      if (this.known.has(a.id) || !this.reached(a.at)) continue;
      this.known.add(a.id);
      const text = this.t.world.reward;
      this.rewards.push({ art: a.art, text: fmt(text.animal, { animal: this.animalInfo(a.id).name }), until: 0 });
    }
    const first = this.rewards[0];
    if (first && !frozen) {
      if (first.until === 0) {
        first.until = this.time + 4;
        play('win');
        voice(first.art, { at: 0.55 });
      } else if (this.time > first.until) {
        this.rewards.shift();
      }
    }

    if (p.moving) {
      this.saveTimer += dt;
      if (this.saveTimer > 3) {
        this.saveTimer = 0;
        this.save();
      }
    }
  }

  /** Island: things that go on by themselves, like the smoke of the factory. */
  protected ambient(dt: number) {
    if (this.s.factoryOff) return;
    // The factory rumbles, louder the nearer you come, and a little less with every pull of the lever.
    hold('factory', this.hears(M.FACTORY.x, M.FACTORY.y, 1100) * (1 - (this.s.lever / PULLS) * 0.5));
    this.puffTimer -= dt;
    if (this.puffTimer <= 0) {
      this.puffTimer = 0.55 * (1 + this.s.lever * 1.2);
      this.puffs.push({ x: M.FACTORY.x - 70 + Math.random() * 14, y: M.FACTORY.y - 182, vx: 12 + Math.random() * 14, age: 0, size: 0.7 + Math.random() * 0.5 });
    }
  }

  // ---------- a sum before picking something up ----------

  /** The pick-up waiting for its sum, and the sum. */
  private gate: { a: Inter; spec: SumSpec; from: { x: number; y: number } } | null = null;
  private passGate = false;

  /**
   * Island: what this action would pick up (its picture), if it is a pick-up that will work right now;
   * null for anything else. Kanjereiland: litter, a sapling from the nursery, fallen fruit.
   */
  protected pickupArt(a: Inter): string | null {
    const s = this.s;
    if (s.carry) return null;
    if (a.kind === 'pick') {
      const stray = s.strays.find((l) => l.id === a.id);
      return stray ? litterItem(stray) : litterById(a.id!).item;
    }
    if (a.kind === 'take') return s.spots.some((n) => n === HOLE) ? 'g-sprout' : null;
    if (a.kind === 'fruit') {
      const f = this.fruit.find((n) => n.id === a.id);
      return f && this.eaters(f.art).length ? f.art : null;
    }
    return null;
  }

  /** Island: things from this island a sum may also count, next to what is picked up. */
  protected sumThings(): string[] {
    return [...new Set(M.LITTER.map((l) => l.item as string)), 'g-apple', 'g-acorn', 'g-sprout'];
  }

  /** Counts down the pick-ups; when it is time, keeps this one waiting and opens a sum. */
  private sumGate(a: Inter): boolean {
    const art = this.pickupArt(a);
    if (!art) return false;
    const s = this.s;
    s.sumIn = (s.sumIn ?? 2) - 1;
    if (s.sumIn > 0) return false;
    // Where the thing is on screen, so the sum can open out of it (see Sum.tsx).
    const up = Math.min(this.tallOf(a) * 0.5, 40);
    this.gate = { a, spec: this.makeSum(art), from: { x: (a.x - this.cam.x) * this.zoom, y: (a.y - up - this.cam.y) * this.zoom } };
    this.hopAt = this.time;
    this.burst(a.x, a.y - up, 8, '#ffd84a');
    play('tap');
    this.onPlace('sum');
    return true;
  }

  /** The sum on screen now. */
  sumSpec(): SumSpec | null {
    return this.gate?.spec ?? null;
  }

  /** Where on the screen the thing waiting for the sum is (the sum opens out of it and closes back into it). */
  sumFrom(): { x: number; y: number } | null {
    return this.gate?.from ?? null;
  }

  /** The sum screen closed: when it was solved, the thing is picked up after all. */
  sumDone(solved: boolean) {
    const g = this.gate;
    this.gate = null;
    if (!g) return;
    const s = this.s;
    // Solved or not, the next few pick-ups go without a sum: closing it must not bring it straight back.
    s.sumIn = 2 + Math.floor(Math.random() * 3);
    if (!solved) return void this.save();
    s.sums = (s.sums ?? 0) + 1;
    this.paused = false;
    this.near = g.a;
    this.passGate = true;
    try {
      this.action();
    } finally {
      this.passGate = false;
    }
    this.save();
  }

  /**
   * A sum about `art` (what is picked up) and one more thing from the island. It grows with the child:
   * first plus up to 10, then up to 15 and minus within 10, then plus and minus up to 20, and for the
   * older ones groups of the same (times tables). Where it starts and how far it goes depends on age:
   * six starts at the beginning and stops at 20, eight starts at 20, nine and ten start with groups.
   */
  private makeSum(art: string): SumSpec {
    const solved = this.s.sums ?? 0;
    const g = grade();
    const level = Math.min([3, 3, 4, 5, 5][g] ?? 3, ([1, 2, 3, 4, 4][g] ?? 2) + (solved < 4 ? 0 : solved < 12 ? 1 : 2));
    const r = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1));
    if (level >= 4 && Math.random() < (level === 4 ? 0.4 : 0.6)) {
      // Groups of the same: at most thirty pictures, so they can still be counted.
      const groups = level === 4 ? r(2, 4) : r(3, 6);
      const each = level === 4 ? r(2, 5) : r(3, 5);
      const product = groups * each;
      const off = [...new Set([product - each, product + each, product - 1, product + 1, product + 2])].filter((n) => n > 0).sort(() => Math.random() - 0.5).slice(0, 2);
      return { a: { art, n: groups }, b: { art, n: each }, op: '×', answer: product, choices: [product, ...off].sort((x, y) => x - y) };
    }
    const others = this.sumThings().filter((x) => x !== art);
    const other = others.length ? others[Math.floor(Math.random() * others.length)] : art;
    const minus = level > 1 && Math.random() < 0.4;
    let a: number;
    let b: number;
    if (!minus) {
      a = level === 1 ? r(1, 5) : level === 2 ? r(2, 9) : r(3, 12);
      const max = level === 1 ? 10 : level === 2 ? 15 : 20;
      b = level === 1 ? r(1, Math.min(5, max - a)) : r(1, max - a);
    } else {
      a = level === 2 ? r(4, 10) : r(8, 20);
      b = r(1, a - (level === 2 ? 1 : 2));
    }
    const answer = minus ? a - b : a + b;
    const wrong = [answer - 2, answer - 1, answer + 1, answer + 2].filter((n) => n >= 0).sort(() => Math.random() - 0.5).slice(0, 2);
    const choices = [answer, ...wrong].sort((x, y) => x - y);
    return { a: { art, n: a }, b: { art: minus ? art : other, n: b }, op: minus ? '-' : '+', answer, choices };
  }

  /** Island: how far the big lever is pulled, 0-1. */
  protected leverNow(): number {
    return this.s.lever / PULLS;
  }

  protected move(dx: number, dy: number) {
    const p = this.p;
    let nx = p.x + dx;
    let ny = p.y + dy;
    // Pushed out of everything in the way. Twice, because getting out of one circle can put you into the
    // one next to it (a car is a row of circles).
    const solids = this.solids();
    for (let pass = 0; pass < 2; pass++) {
      for (const c of solids) {
        const reach = c.r + BODY;
        const d = dist(nx, ny, c.x, c.y);
        if (d >= reach) continue;
        // Out on the side you came from: going fast (or a car coming at you) must not pop you out the far side.
        let ox = nx - c.x;
        let oy = ny - c.y;
        if (ox * (p.x - c.x) + oy * (p.y - c.y) < 0 || d < 0.01) {
          ox = p.x - c.x;
          oy = p.y - c.y;
        }
        const ol = Math.hypot(ox, oy);
        if (ol < 0.01) continue;
        nx = c.x + (ox / ol) * reach;
        ny = c.y + (oy / ol) * reach;
      }
    }
    if (!this.walkable(nx, ny)) {
      if (this.walkable(nx, p.y)) ny = p.y;
      else if (this.walkable(p.x, ny)) nx = p.x;
      else {
        // Against an edge that runs at a slant (a river bank, a round pond): slide along it, turning the step
        // a little and then more, to either side. Never back.
        const sx = nx - p.x;
        const sy = ny - p.y;
        let slid = false;
        for (const turn of [0.5, 0.9, 1.3]) {
          // Turned, the step is shorter: only the part of it that still goes the way you were going.
          const c = Math.cos(turn);
          for (const side of [1, -1]) {
            const s = Math.sin(turn) * side;
            const tx = p.x + (sx * c - sy * s) * c;
            const ty = p.y + (sx * s + sy * c) * c;
            if (this.walkable(tx, ty)) {
              nx = tx;
              ny = ty;
              slid = true;
              break;
            }
          }
          if (slid) break;
        }
        if (!slid) return;
      }
    }
    p.x = nx;
    p.y = ny;
  }

  /** Where on screen the action button goes: right by the thing, on the side away from the player. */
  protected buttonPlace(a: Inter): { x: number; y: number; below: boolean } {
    // How tall the thing is, so the button does not cover it.
    let up = this.tallOf(a);
    // Stay above the player's head too when they stand right next to it.
    if (Math.abs(this.p.x - a.x) < 80) up = Math.max(up, a.y - this.p.y + 86);
    const z = this.zoom;
    const k = this.ui; // the button itself is this much bigger on a large screen
    const x = Math.min(this.vw - 92 * k, Math.max(92 * k, (a.x - this.cam.x) * z));
    const above = (a.y - up - this.cam.y) * z;
    // Under the thing when the player stands behind it, or when there is no room above.
    const below = this.p.y < a.y - 8 || above < 190 * k;
    const y = below ? (a.y + (a.kind === 'throw' ? 40 : 22) - this.cam.y) * z : above;
    return { x: Math.round(x), y: Math.round(Math.min(this.vh - 110 * k, y)), below };
  }

  /** The action button for the thing the player stands next to. */
  protected button(a: Inter): Pick<NonNullable<Hud['action']>, 'label' | 'art' | 'done' | 'of'> {
    const s = this.s;
    const w = this.t.world;
    const one = (label: string, art: string) => ({ label, art, done: 0, of: 1 });
    switch (a.kind) {
      case 'pick':
        // A blown-in piece is gone from the ground the moment it is picked up; the button may still
        // show for that one frame, so it then takes the picture from the player's hands.
        const carried = this.s.carry?.kind === 'litter' && this.s.carry.id === a.id ? this.s.carry : null;
        const stray = this.s.strays.find((l) => l.id === a.id) ?? carried;
        return one(w.actions.pick, stray ? litterItem(stray) : litterById(a.id!).item);
      case 'throw':
        return one(fmt(w.actions.throw, { bin: this.t.sorting.bins[a.bin!] }), `bin-${a.bin}`);
      case 'take':
        return one(w.actions.take, 'g-sprout');
      case 'dig':
        return { label: w.actions.dig, art: 'shovel', done: s.spots[a.i!], of: HOLE };
      case 'plant':
        return one(w.actions.plant, 'g-sprout');
      case 'water':
        return one(w.actions.water, 'watering-can');
      case 'fill':
        return one(w.actions.fill, 'watering-can');
      case 'enter':
        return one(w.actions.enter, 'workshop');
      case 'house': {
        const spot = this.roomSpots().find((r) => r.key === a.id);
        return one(spot ? roomText(w.houses, spot.room).button : '', spot?.art ?? 'house');
      }
      case 'build':
        return one(w.actions.build, 'kit');
      case 'lever':
        return { label: w.actions.lever, art: 'tool-lever', done: s.lever, of: PULLS };
      case 'talk':
        return one(fmt(w.actions.talkTo, { who: this.speaker(a.npc!).name }), portrait(a.npc!));
      case 'greet':
        return one(w.actions.greet, this.g.animals.find((n) => n.id === a.animal)!.art);
      case 'boat':
        return one(w.actions.boat, 'boat-world');
      case 'sow':
        return one(w.actions.sow, s.carry?.kind === 'seed' ? s.carry.art : 'seeds');
      case 'lift':
        return one(w.actions.lift, (a.id === 'wild' ? M.FLOWERS[a.i!]?.art : s.gifts[a.i!]?.art) ?? 'seeds');
      case 'shop':
        return one(w.actions.shop, portrait('oma'));
      case 'isle':
        return { label: a.isle!.label, art: a.isle!.art, done: a.isle!.done ?? 0, of: a.isle!.of ?? 1 };
      case 'poke':
        return one(w.poke.labels[a.poke!.verb], a.poke!.art);
      case 'grab': {
        const d = s.dropped?.[a.i!];
        return one(w.actions.lift, d ? this.heldArt(d.carry) : 'kist');
      }
      case 'fruit':
        return one(w.actions.lift, this.fruit.find((f) => f.id === a.id)?.art ?? 'g-apple');
      case 'feed': {
        const food = this.carriedFood() ?? 'g-apple';
        return one(fmt(w.poke.food.give, { fruit: w.poke.food.names[food] ?? '' }), food);
      }
    }
  }

  /** The steps of the job at hand, as a little checklist. */
  protected steps(quest: QuestId): Hud['steps'] {
    const s = this.s;
    const w = this.t.world.steps;
    const carry = s.carry?.kind;
    if (carry === 'seed') return [{ text: w.sow, done: false }];
    switch (quest) {
      case 'litter':
        return [
          { text: w.pick, done: carry === 'litter' },
          { text: w.sort, done: false },
        ];
      case 'trees': {
        if (!s.tools) return [{ text: w.sam, done: false }];
        const i = this.spotToDo();
        const n = i < 0 ? 0 : s.spots[i];
        return [
          { text: w.dig, done: n >= HOLE },
          { text: w.sapling, done: n >= PLANTED || (n === HOLE && carry === 'sapling') },
          { text: w.plant, done: n >= PLANTED },
          { text: w.fetchWater, done: n >= WATERED || (n === PLANTED && s.carry?.kind === 'can' && !s.carry.empty) },
          { text: w.water, done: n >= WATERED },
        ];
      }
      case 'wind':
        return [
          { text: w.puzzle, done: carry === 'kit' },
          { text: w.carry, done: false },
          { text: w.build, done: false },
        ];
      case 'factory':
        return [{ text: w.lever, done: false }];
      default:
        return [];
    }
  }

  /** Island: the job at hand, for the top of the screen. */
  protected job(): Pick<Hud, 'title' | 'jobKey' | 'allDone' | 'count' | 'total' | 'steps' | 'holding' | 'finish'> {
    const s = this.s;
    const quest = this.quest();
    const nearBins = M.BINS.some((b) => dist(this.p.x, this.p.y, b.x, b.y) < 210);
    const counts: Record<QuestId, [number, number]> = {
      litter: [s.sorted.length, M.LITTER.length],
      trees: [this.treesDone(), M.SPOTS.length],
      wind: [this.millsDone(), M.MILLS.length],
      factory: [s.lever, PULLS],
      done: [1, 1],
    };
    const item = s.carry?.kind === 'litter' && nearBins ? litterItem(s.carry) : null;
    return {
      title: this.t.world.quests[quest],
      jobKey: quest,
      allDone: quest === 'done',
      count: counts[quest][0],
      total: counts[quest][1],
      steps: this.steps(quest),
      holding: item && { art: item, name: this.t.sorting.items[item], ask: this.t.world.holding },
      finish: this.t.world.finish,
    };
  }

  /** What the mouse cursor should show. */
  protected cursorNow(): Hud['cursor'] {
    const a = this.hover;
    if (!a) return this.hoverWalk ? { mode: 'walk', art: RIDE_ICON[this.riding() ?? ''] ?? 'walk' } : null;
    const { label, art } = this.button(a);
    return { mode: 'act', art, label, close: this.near !== null && keyOf(this.near) === keyOf(a) };
  }

  /** The seeds Oma's shop sold last time we looked: a finished job that adds some gets a note. */
  private seedsOpen: Set<string> | null = null;

  /** Tells the player when a finished job brought new seeds to Oma's shop. */
  protected newSeeds(isles: Hud['isles']) {
    const now = M.SEEDS.filter((seed) => seedOpen(seed, isles)).map((seed) => seed.art);
    const before = this.seedsOpen;
    this.seedsOpen = new Set(now);
    // A new island's seeds are announced by the island opening; here only what a job brought.
    const fresh = before ? M.SEEDS.filter((seed) => !before.has(seed.art) && this.seedsOpen!.has(seed.art) && (seed.after ?? 0) > 0) : [];
    if (fresh.length === 0) return;
    const names = this.t.world.shop.seeds;
    this.note(fmt(this.t.world.shop.unlocked, { what: fresh.map((seed) => names[seed.art]).join(', ') }));
    play('win', { at: 0.4 });
  }

  /** The speech line that was up last, so whoever says it moves their mouth for a moment when it comes. */
  private spoken: { lines: readonly string[]; i: number } | null = null;

  /** While a new line is up, the person saying it talks for about as long as it takes to say it. */
  private mouth(face: string | undefined) {
    const d = this.dialog;
    if (d?.lines === this.spoken?.lines && d?.i === this.spoken?.i) return;
    this.spoken = d ? { lines: d.lines, i: d.i } : null;
    if (d && face) speaks(face, Math.min(3.2, 0.6 + d.lines[d.i].length * 0.045));
  }

  protected emit() {
    const s = this.s;
    const isles = this.islesNow();
    this.newSeeds(isles);
    const who = this.dialog ? this.speaker(this.dialog.who) : null;
    this.mouth(who?.face);
    const hud: Hud = {
      started: s.started,
      health: this.health(),
      ...this.job(),
      action: this.near && keyOf(this.near) === this.offered ? { ...this.button(this.near), ...this.buttonPlace(this.near) } : null,
      dialog: this.dialog && who ? { who: this.dialog.who, ...who, text: this.dialog.lines[this.dialog.i] } : null,
      toast: this.toast && this.toast.until > this.time ? { text: this.toast.text, good: this.toast.good, out: this.toast.until - this.time < 0.3 } : null,
      animals: [...s.animals],
      names: { ...s.names },
      book: this.g.animals.map((a) => ({ id: a.id, art: a.art, name: this.animalInfo(a.id).name, ideas: this.animalInfo(a.id).ideas })),
      finished: this.finished,
      isle: this.isleIndex,
      isles,
      zoom: this.zoomRoom(),
      points: s.points,
      owned: [...s.owned],
      // Swimming is not riding anything: no bell.
      bell: this.riding() !== null && this.riding() !== 'swim',
      drop: this.canDrop() && s.carry ? { art: this.heldArt(s.carry), nudge: this.time < this.dropNudge } : null,
      reward: this.rewards[0]?.until ? { art: this.rewards[0].art, text: this.rewards[0].text } : null,
      cursor: this.cursorNow(),
      weather: this.wx,
      bookNew: (s.deeds?.length ?? 0) > (s.bookSeen ?? 0),
    };
    const json = JSON.stringify(hud);
    if (json !== this.hudJson) {
      this.hudJson = json;
      this.onHud(hud);
    }
  }

  // ---------- drawing ----------

  /** A little speech bubble with a short line, its point at (x, y). */
  protected bubble(text: string, x: number, y: number) {
    const ctx = this.ctx;
    ctx.save();
    ctx.font = "600 16px 'Fredoka Variable', sans-serif";
    const w = Math.min(260, ctx.measureText(text).width + 20);
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - 28, w, 28, 14);
    ctx.moveTo(x - 7, y);
    ctx.lineTo(x, y + 9);
    ctx.lineTo(x + 7, y);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(x - 6, y - 3, 12, 4);
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y - 14, w - 12);
    ctx.restore();
  }

  /**
   * The player on a bike, standing on the ground at (x, gy). Riding mostly up or down the screen the bike is
   * seen from the back or the front; otherwise from the side, tilted a little the way it goes, with turning
   * wheels and pedals.
   */
  protected drawRider(x: number, gy: number, held?: () => void) {
    this.drawCyclist(x, gy, this.look, this.heading, this.rideDist, this.p.moving, held);
  }

  /**
   * Someone on a bike, standing on the ground at (x, gy), going the way of `heading`, after riding `dist`
   * (that turns the wheels and the pedals). Riding mostly up or down the screen the bike is seen from the
   * back or the front; otherwise from the side, tilted a little the way it goes.
   */
  protected drawCyclist(x: number, gy: number, look: Look, heading: number, dist: number, moving: boolean, held?: () => void, alpha = 1) {
    const ctx = this.ctx;
    const hx = Math.cos(heading);
    const hy = Math.sin(heading);
    const phase = dist * 0.058; // the pedals: as fast as the legs walk
    const bob = moving ? Math.abs(Math.sin(phase * 0.9)) * 1.2 : 0;
    const still = { flip: false, phase, moving: false, time: this.time };
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, gy);
    if (Math.abs(hy) > 0.82) {
      // Straight towards us or away: a narrow bike, the rider sitting up on it.
      const art = hy > 0 ? 'bike-d' : 'bike-u';
      ctx.rotate(moving ? Math.sin(phase * 0.45) * 0.035 : 0); // the bike rocks a little with the pedalling
      if (hy < 0) this.sprite(art, 0, 0, 74, { alpha });
      drawPerson(ctx, 0, -33 - bob, look, { ...still, facing: hy > 0 ? 'down' : 'up', ride: true }, held);
      if (hy > 0) this.sprite(art, 0, 0, 74, { alpha });
      ctx.restore();
      return;
    }
    const flip = hx < 0;
    const tilt = Math.max(-0.3, Math.min(0.3, Math.atan2(hy, Math.abs(hx)) * 0.45)) * (flip ? -1 : 1);
    ctx.fillStyle = 'rgba(20,40,60,.18)';
    ellipse(ctx, 0, 0, BIKE.axle + BIKE.r * 0.8, 6);
    ctx.fill();
    ctx.rotate(tilt);
    if (flip) ctx.scale(-1, 1);
    // The wheels turn as far as the bike goes.
    for (const ax of [-BIKE.axle, BIKE.axle]) drawWheel(ctx, ax, -BIKE.r, BIKE.r, dist / BIKE.r);
    const frame = this.imgs.get('bike-frame');
    if (frame?.naturalWidth) ctx.drawImage(frame, BIKE.img.x, BIKE.img.y - bob * 0.3, BIKE.img.size, BIKE.img.size);
    // The cranks, turning with the feet (the far one darker, behind).
    const [cx, cy] = BIKE.crank;
    for (const [k, shade] of [[Math.PI, 0.6], [0, 1]] as const) {
      const a = phase * 0.9 + k;
      const px = cx + Math.cos(a) * 7;
      const py = cy + Math.sin(a) * 7;
      ctx.strokeStyle = INK;
      ctx.lineCap = 'round';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.fillStyle = mix(INK, '#8a96a8', shade);
      ctx.fillRect(px - 4, py - 1.5, 8, 3);
    }
    // The kid: its own drawing is not mirrored again (it is already).
    drawPerson(ctx, BIKE.seat[0], BIKE.seat[1] - bob, look, { ...still, facing: 'side', ride: true }, held);
    ctx.restore();
  }

  protected sprite(
    id: string, x: number, y: number, h: number,
    o: {
      flip?: boolean; alpha?: number; rot?: number; scale?: number; shadow?: boolean; lift?: number; crop?: number;
      /** Squashed this much from top to bottom (a wing beat). */
      squash?: number;
      /** For buildings drawn at an angle: how far above the bottom the middle of the floor is (part of the height). */
      base?: number;
    } = {},
  ) {
    const img = this.imgs.get(id);
    if (!img || !img.naturalWidth) return;
    const ctx = this.ctx;
    const crop = o.crop ?? 0; // part of the top of the picture to leave out
    const w = (h * img.naturalWidth) / img.naturalHeight;
    const sink = h * (this.foot.get(id) ?? 0); // the empty strip under the drawing
    ctx.save();
    ctx.translate(x, y);
    if (o.base) {
      // A dark patch of ground right under the floor, so the building stands instead of floats.
      ctx.fillStyle = 'rgba(20,40,60,.22)';
      ellipse(ctx, 0, -h * o.base, w * 0.5, h * (o.base + 0.025));
      ctx.fill();
    } else if (o.shadow !== false) {
      ctx.fillStyle = 'rgba(20,40,60,.18)';
      ellipse(ctx, 0, 0, w * 0.36 * (o.scale ?? 1), (h * 0.05 + 4) * (o.scale ?? 1));
      ctx.fill();
    }
    ctx.translate(0, -(o.lift ?? 0));
    if (o.rot) ctx.rotate(o.rot);
    const s = o.scale ?? 1;
    ctx.scale((o.flip ? -1 : 1) * s, s * (o.squash ?? 1));
    ctx.globalAlpha = o.alpha ?? 1;
    ctx.drawImage(
      img, 0, img.naturalHeight * crop, img.naturalWidth, img.naturalHeight * (1 - crop),
      -w / 2, sink - h * (1 - crop), w, h * (1 - crop),
    );
    ctx.restore();
    // Remembered for pointing at it (drawnNear): whole, upright, plainly drawn pictures only.
    if (!crop && !o.squash && (o.alpha ?? 1) > 0.3) {
      let list = this.drawnNow.get(id);
      if (!list) this.drawnNow.set(id, (list = []));
      list.push({ x, y: y - (o.lift ?? 0), h: h * s });
    }
  }

  /** A thing in the hands or in the air, drawn with its middle at (x, y). */
  protected drawItem(item: Held, x: number, y: number, size = 1, flip = this.heldFlip(item)) {
    if (item.kind === 'seed' && !item.dug) {
      // A seed packet shows on its front what is inside: the very plant that will come up.
      const h = 36 * size;
      this.sprite('packet', x, y + h / 2, h, { shadow: false });
      this.sprite(item.art, x - h * 0.02, y + h * 0.37, h * 0.6, { shadow: false });
      return;
    }
    const h = this.heldSize(item) * size;
    // A bunch (a bed of carrots): the pictures fanned out side by side, a little smaller.
    if (item.kind === 'thing' && (item.n ?? 1) > 1) {
      const n = item.n!;
      const b = h * 0.8;
      for (let k = 0; k < n; k++) {
        const side = k - (n - 1) / 2;
        this.sprite(item.art, x + side * b * 0.38, y + b / 2 + Math.abs(side) * b * 0.08, b, { shadow: false, flip, rot: side * 0.3 });
      }
      return;
    }
    // The watering can is drawn mirrored, so its spout points the way the player looks.
    this.sprite(this.heldArt(item), x, y + h / 2, h, { shadow: false, flip });
  }

  /** The watering can is drawn mirrored in the hands, so its spout points the way the player looks. */
  protected heldFlip(item: Held): boolean {
    return item.kind === 'can' || (item.kind === 'thing' && item.art === 'watering-can');
  }

  /** The picture of a thing in the hands. */
  protected heldArt(item: Held): string {
    return item.kind === 'litter' ? litterItem(item)
      : item.kind === 'sapling' ? 'g-sprout'
      : item.kind === 'seed' ? item.art
      : item.kind === 'can' ? 'watering-can'
      : item.kind === 'thing' || item.kind === 'tool' ? item.art
      : item.kind;
  }

  /** How tall a thing in the hands is drawn. */
  protected heldSize(item: Held): number {
    // Fruit for an animal is small enough to hold in one hand.
    const food = item.kind === 'thing' && item.tag === FOOD_TAG;
    // An animal in your arms keeps (about) its own size.
    if (item.kind === 'thing' && item.tag.startsWith(PET_TAG)) return Math.max(24, animalH({ art: item.art }) * 0.9);
    const big = item.kind === 'kit' || item.kind === 'shovel' || (item.kind === 'tool' && !SMALL_TOOLS.has(item.art)) || (item.kind === 'thing' && !food);
    // A flower lifted out of the ground keeps its own size.
    return food ? SIZE.heldFood : item.kind === 'seed' ? SIZE.gift : big ? SIZE.heldBig : SIZE.held;
  }

  /** 0 → 1 with a little overshoot, for things that pop into the world. */
  protected pop(since: number, speed = 2.2): number {
    const q = Math.min(1, Math.max(0, (this.time - since) * speed));
    return q < 1 ? q * (1 + 1.4 * (1 - q)) : 1;
  }

  protected draw() {
    // The drawings of the frame before are where things are now (drawnNear); this frame starts a new list.
    [this.drawnLast, this.drawnNow] = [this.drawnNow, this.drawnLast];
    this.drawnNow.clear();
    const ctx = this.ctx;
    const dpr = this.canvas.width / this.vw;
    const z = this.zoom;
    const h = Math.min(1, this.shown / 100);
    const t = this.time;
    const s = this.s;
    const cam = this.cam;
    const viewW = this.vw / z;
    const viewH = this.vh / z;
    const inView = (x: number, y: number, pad = 240) =>
      x > cam.x - pad && x < cam.x + viewW + pad && y > cam.y - pad && y < cam.y + viewH + pad + 100;

    ctx.setTransform(dpr * z, 0, 0, dpr * z, -cam.x * dpr * z, -cam.y * dpr * z);

    // Sea, beach and grass get their colour back as the island heals.
    const th = this.g.theme;
    const tone = (two: [string, string]) => mix(two[0], two[1], h);
    ctx.fillStyle = tone(th.sea);
    ctx.fillRect(cam.x, cam.y, viewW, viewH);
    this.drawSea(t, h, inView);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = `rgba(255,255,255,${0.2 + h * 0.2})`;
    ctx.lineWidth = 46 + Math.sin(t * 1.4) * 8;
    ctx.stroke(this.sand);
    ctx.strokeStyle = `rgba(255,255,255,${0.3 + h * 0.3})`;
    ctx.lineWidth = 16 + Math.sin(t * 1.4 + 1) * 5;
    ctx.stroke(this.sand);
    if (th.shelf) {
      // An ice shelf: the land stands on a blue wall of ice.
      ctx.save();
      ctx.fillStyle = mix(tone(th.shelf), '#ffffff', 0.35);
      ctx.translate(0, 30);
      ctx.fill(this.sand);
      ctx.fillStyle = tone(th.shelf);
      ctx.translate(0, -12);
      ctx.fill(this.sand);
      ctx.restore();
    }
    ctx.fillStyle = tone(th.sand);
    ctx.fill(this.sand);
    ctx.fillStyle = tone(th.grass);
    ctx.fill(this.grass);
    ctx.strokeStyle = tone(th.grassEdge);
    ctx.lineWidth = 5;
    ctx.stroke(this.grass);

    for (const patch of this.g.patches) {
      if (patch.rise) continue;
      ctx.fillStyle = tone(patch.colour);
      ellipse(ctx, patch.x, patch.y, patch.rx, patch.ry);
      ctx.fill();
    }
    // Raised ground (a terp, a mound, a snow hill): over the flat patches, so it can stand on one.
    for (const r of this.rises()) if (inView(r.x, r.y, r.rx + 20)) drawRise(ctx, r, tone(r.colour), r.shade && tone(r.shade));

    const lift = (x: number, y: number) => this.groundLift(x, y);
    if (this.g.relief) drawRelief(ctx, this.g.relief, h, t, inView, lift);

    if (th.snow) drawSnowTufts(ctx, this.tufts, tone(th.tuft), h, t, inView, lift);
    else {
      ctx.strokeStyle = tone(th.tuft);
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (const [x, y] of this.tufts) {
        if (!inView(x, y, 20)) continue;
        const up = this.groundLift(x, y);
        ctx.moveTo(x - 5, y - 6 - up);
        ctx.lineTo(x, y - up);
        ctx.lineTo(x + 5, y - 7 - up);
      }
      ctx.stroke();
    }

    // Paths, and the narrow lanes to the doors: all the edges first, so where a lane meets a path they run into each other.
    const roads = [...this.g.paths.map((path) => ({ path, w: 0 })), ...(this.g.lanes ?? []).map((path) => ({ path, w: 14 }))];
    for (const [width, colour] of [[50, tone(th.pathEdge)], [40, tone(th.path)]] as const) {
      ctx.strokeStyle = colour;
      for (const { path, w } of roads) {
        ctx.lineWidth = width - w;
        ctx.beginPath();
        ctx.moveTo(path[0][0], path[0][1]);
        for (let i = 1; i < path.length - 1; i++) {
          const mx = (path[i][0] + path[i + 1][0]) / 2;
          const my = (path[i][1] + path[i + 1][1]) / 2;
          ctx.quadraticCurveTo(path[i][0], path[i][1], mx, my);
        }
        const end = path[path.length - 1];
        ctx.lineTo(end[0], end[1]);
        ctx.stroke();
      }
    }

    // Ponds
    for (const pond of this.g.ponds) {
      ctx.lineWidth = 7;
      ctx.strokeStyle = tone(th.pondEdge);
      ellipse(ctx, pond.x, pond.y, pond.rx, pond.ry);
      ctx.fillStyle = tone(th.pond);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${0.25 + h * 0.35})`;
      ctx.lineWidth = 4;
      const k = pond.rx / 140;
      for (const [ox, oy, r] of [[-50, -20, 26], [40, 18, 20], [70, -30, 14]]) {
        ctx.beginPath();
        ctx.arc(pond.x + ox * k + Math.sin(t + ox) * 4, pond.y + oy * k, r * k, Math.PI * 1.1, Math.PI * 1.7);
        ctx.stroke();
      }
    }

    // Where to fill the watering can: a bright circle on the water, with ripples running out of it.
    const dip = this.anim?.kind === 'dip' && this.anim.at ? this.anim : null;
    if (this.fillNow() || (dip && this.time - dip.t0 < DIP_IN * dip.dur)) {
      const { x, y } = M.FILL;
      for (const shift of [0, 0.5]) {
        const q = (t * 0.8 + shift) % 1;
        ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - q)})`;
        ctx.lineWidth = 3;
        ellipse(ctx, x, y, 30 + q * 26, 13 + q * 11);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ellipse(ctx, x, y, 30, 13);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    drawPier(ctx, this.g.pier.x, this.g.pier.y, this.g.pier.w, this.g.pier.h);
    // The boat, with the player on board during a trip.
    const boat = this.boatNow();
    // Pointing at the boat, or on the way to it: it glows, under the boat itself (and bobbing along with it).
    const goingOn = this.goal?.tall !== undefined && this.want && this.goal.pic?.art === 'boat-world';
    if ((this.hover?.kind === 'boat' || goingOn) && !boat.riding) {
      const pic = this.hover?.kind === 'boat' ? this.pointPic(this.hover) : this.goal!.pic;
      if (pic) {
        ctx.save();
        ctx.translate(0, boatBob(t));
        this.drawGlow(pic, (Math.sin(t * 4) + 1) / 2);
        ctx.restore();
      }
    }
    drawBoat(ctx, boat.x, boat.y, t, this.imgs.get('boat-world'), boat.riding ? () => {
      const pose = { ...this.p, moving: false };
      drawPerson(ctx, 0, 0, this.look, pose);
    } : undefined);

    // Flat things on the ground
    const pulse = (Math.sin(t * 4) + 1) / 2;
    this.drawFlat(inView, pulse);
    this.drawPointing(pulse);

    // Everything that stands up, sorted from back to front.
    const things: { y: number; draw: () => void }[] = [];
    // What stands on raised ground is drawn as high as the ground is there.
    const add = (x: number, y: number, draw: () => void) => inView(x, y) && things.push({ y, draw: this.lifted(x, y, draw) });

    // Tall things turn see-through while the player walks behind them.
    const seeThrough = (x: number, y: number, size: number) => {
      const p = this.p;
      return p.y < y - 4 && p.y > y - size * 0.8 && Math.abs(p.x - x) < size * 0.42 ? 0.4 : 1;
    };
    this.drawThings(add, seeThrough, pulse);
    // A building you have not been inside yet gets the same little "!" as a new animal: something new here.
    // (Not a picture of the game: a floating thing looks like something to pick up.)
    // Once its game was played to the end it gets a green tick instead; you can still go in and play again.
    this.roomSpots().forEach((r) => {
      if (this.roomPlays(r.key)) {
        add(r.x, r.y + 0.5, () => this.drawTick(r.x + r.h * 0.3, r.y - r.h * 0.86, pulse));
        return;
      }
      add(r.x, r.y + 0.5, () => {
        ctx.font = "700 30px 'Fredoka Variable', sans-serif";
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#fff';
        ctx.fillStyle = '#ff6b5e';
        // The same spot as the green tick of a finished building: it shows one of the two, never both.
        const bx = r.x + r.h * 0.3;
        const by = r.y - r.h * 0.86 - pulse * 5;
        ctx.strokeText('!', bx, by);
        ctx.fillText('!', bx, by);
      });
    });
    add(this.g.shop.x, this.g.shop.y, () => this.drawShop(this.g.shop.x, this.g.shop.y, t));
    s.gifts.forEach((g) => {
      if ((g.isle ?? 0) !== this.isleIndex) return;
      const since = this.appeared.get(giftKey(g));
      if (since !== undefined && since > t) return; // the seeds are still on their way
      // Each flower sways to its own beat, wherever it stands in the list.
      const rot = Math.sin(t * 1.5 + g.x) * 0.05;
      const grow = g.grow;
      if (grow === undefined) {
        add(g.x, g.y, () => this.sprite(g.art, g.x, g.y, plantH(g.art), { scale: since === undefined ? 1 : this.pop(since), rot }));
      } else if (grow < 0.15) {
        // Just sown: a patch of turned earth with little seeds in it.
        add(g.x, g.y, () => {
          const ctx = this.ctx;
          ctx.fillStyle = '#8a5a36';
          ellipse(ctx, g.x, g.y, 15, 6);
          ctx.fill();
          ctx.fillStyle = '#f3e3b0';
          for (let d = 0; d < 3; d++) {
            ellipse(ctx, g.x - 7 + d * 7, g.y - (d % 2) * 2.5, 2.2, 1.6);
            ctx.fill();
          }
        });
      } else if (grow < 0.45) {
        add(g.x, g.y, () => this.sprite('g-sprout', g.x, g.y, 14 + grow * 40, { rot }));
      } else {
        // The flower itself, getting taller until it is fully grown.
        add(g.x, g.y, () => this.sprite(g.art, g.x, g.y, plantH(g.art) * (0.4 + 0.6 * ((grow - 0.45) / 0.55)), { rot }));
      }
    });
    // Things the player put down, standing on the ground where they landed.
    this.droppedHere().forEach((d) => {
      const since = this.appeared.get(dropKey(d));
      if (since !== undefined && since > t) return; // still on its way
      add(d.x, d.y, () => {
        if (d.carry.kind === 'seed' && !d.carry.dug) return this.drawItem(d.carry, d.x, d.y - 18);
        this.sprite(this.heldArt(d.carry), d.x, d.y, this.heldSize(d.carry) * 1.1, { scale: since === undefined ? 1 : this.pop(since), flip: !!d.flip });
      });
    });
    // Fallen fruit: a drop from the tree with two little bounces, and it fades away after a while.
    this.fruit = this.fruit.filter((f) => t < f.t0 + FRUIT_LIFE);
    this.fruit.forEach((f) => {
      const q = (t - f.t0) / FRUIT_FALL;
      if (q < 0) return; // still in the tree
      const lift = q < 0.6 ? f.top * (1 - (q / 0.6) ** 2)
        : q < 0.85 ? Math.sin(((q - 0.6) / 0.25) * Math.PI) * 12
        : q < 1 ? Math.sin(((q - 0.85) / 0.15) * Math.PI) * 4 : 0;
      const alpha = Math.min(1, (f.t0 + FRUIT_LIFE - t) / 3);
      add(f.x, f.y, () => this.sprite(f.art, f.x, f.y, f.art === 'g-coconut' ? SIZE.coconut : SIZE.fruit, { lift, alpha, rot: q < 1 ? q * 3 : 0.3 }));
    });
    this.g.animals.forEach((a, i) => {
      if (!this.visible(a.id, a.at)) return;
      const pos = this.animalAt(a, i);
      add(pos.x, pos.y, () => {
        const o = { scale: this.pop(this.appeared.get(a.id)!), lift: pos.lift + this.wob(`animal:${a.id}`).lift, shadow: !a.swim, rot: pos.rot };
        const wing = pos.wings && wingFrame(a.art, pos.wings.beat, pos.wings.glide);
        const img = wing && this.imgs.get(wing.id);
        if (a.leap) {
          this.drawLeaper(a, i, h, o.scale);
        } else if (wing && img?.naturalWidth) {
          // In the air: as long as the bird is standing up, wings and all.
          const h = (animalH(a) * 1.5 * img.naturalHeight) / img.naturalWidth;
          this.sprite(wing.id, pos.x, pos.y, h, { ...o, flip: pos.flip, squash: wing.squash });
        } else {
          this.sprite(onFoot(a.art), pos.x, pos.y, animalH(a), { ...o, flip: pos.flip !== FACES_LEFT.has(a.art) });
        }
        if (!s.animals.includes(a.id)) {
          // A little "!" so children notice a new friend.
          ctx.font = "700 22px 'Fredoka Variable', sans-serif";
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineWidth = 5;
          ctx.strokeStyle = '#fff';
          ctx.fillStyle = '#ff6b5e';
          const by = pos.y - pos.lift - animalH(a) - 14 - pulse * 4;
          ctx.strokeText('!', pos.x, by);
          ctx.fillText('!', pos.x, by);
        }
      });
    });
    // Gone in a puff on the way to the boat: not drawn until it poofs up on board.
    const vanished = this.voyage?.kind === 'out' && !!this.voyage.poof && this.time - this.voyage.t0 >= 0.12;
    if (!boat.riding && !vanished) things.push({
      y: this.p.y,
      draw: this.lifted(this.p.x, this.p.y, () => {
        // A little jump when picking something up or putting it down.
        const hop = (t - this.hopAt) / 0.28;
        const lift = (hop >= 0 && hop < 1 ? Math.sin(Math.PI * hop) * 7 : 0) + this.playerLift();
        const p = this.p;
        const anim = this.anim;
        // In the hands: the tool being used, else what is carried, else the tool of the job.
        const idle = this.idleTool();
        const tool = (item: Held | null) => (item?.kind === 'shovel' ? 'shovel' : item?.kind === 'tool' ? item.art : null);
        // While the can is off filling itself in the pond, the hands are empty.
        const held: Held | null = anim?.at ? null : anim ? anim.item : t < this.catching ? null : (s.carry ?? idle);
        // With something else in the hands, the tool sticks out of the backpack.
        const onBack = idle !== null && tool(held) !== tool(idle) && t >= this.catching;
        const backShovel = () => this.sprite(tool(idle)!, p.x + (p.facing === 'side' ? (p.flip ? 15 : -15) : 9), p.y - 30 - lift, 38, { shadow: false, rot: p.flip ? 0.3 : -0.3 });
        if (onBack && p.facing !== 'up') backShovel();
        // On a bike: the bike under the player, who sits on the saddle and looks the way it rides.
        const holding = held ? () => {
          const q = anim ? Math.min(1, Math.max(0, (t - anim.t0) / anim.dur)) : 0;
          if (anim?.kind === 'dig') {
            // Two quick scoops.
            const down = Math.abs(Math.sin(q * Math.PI * 2));
            // The blade goes forward and down into the hole.
            ctx.translate(6 + down * 5, down * 9);
            ctx.rotate(-down * 0.75);
          } else if (anim?.kind === 'pour') {
            ctx.translate(6, -5);
            ctx.rotate(Math.min(1, q * 5) * 0.8);
          } else if (anim?.kind === 'dip') {
            const dip = Math.sin(Math.PI * q);
            ctx.translate(4, dip * 15);
            ctx.rotate(dip * 0.6);
          } else if (anim?.kind === 'shake') {
            // Tipped forward over the ground with its opening down, wiggling quickly: shaking seeds out of a bag.
            ctx.translate(9, -6);
            ctx.rotate(Math.min(1, q * 6) * 0.95 + Math.sin(q * Math.PI * 12) * 0.16);
          } else if (anim?.kind === 'turn') {
            ctx.translate(8, -4);
            ctx.rotate(Math.sin(q * Math.PI * 3) * 0.9);
          } else if (held.kind === 'shovel' || (held.kind === 'tool' && !SMALL_TOOLS.has(held.art))) {
            ctx.translate(8, 0);
            ctx.rotate(0.12);
          }
          // Tools are held by their handle: the shovel near the top of its shaft with the
          // blade down by the feet, the wrench by its grip with the jaw up.
          const long = held.kind === 'shovel' || (held.kind === 'tool' && !SMALL_TOOLS.has(held.art));
          const grip = long ? 13 : held.kind === 'wrench' ? -9 : 0;
          this.drawItem(held, 0, grip, long ? 1.4 : 1.2);
        } : undefined;
        if (this.riding()) this.drawRider(p.x, p.y + 4 - lift, holding);
        // The painted kid (doll.ts); the one drawn in code while its pictures load.
        else drawPerson(ctx, p.x, p.y - lift, this.look, p, holding);
        if (onBack && p.facing === 'up') backShovel();
        if (t < this.rangAt + 1.3) this.bubble(this.t.world.isle.bell, p.x, p.y - 120 - lift);
      }),
    });
    // Water from the can, over the player when it goes forward or down, behind when it goes up.
    if (this.stream) things.push({ y: this.p.y + (this.p.facing === 'up' ? -1 : 1), draw: this.lifted(this.p.x, this.p.y, () => this.drawStream()) });
    // The can filling itself in the pond.
    const dipping = this.anim?.kind === 'dip' && this.anim.at ? this.anim : null;
    if (dipping) things.push({ y: dipping.at!.y, draw: this.lifted(dipping.at!.x, dipping.at!.y, () => this.drawDip(dipping)) });
    things.sort((a, b) => a.y - b.y).forEach((thing) => thing.draw());
    // Puffs where somebody vanished.
    this.poofs = this.poofs.filter((f) => t - f.t0 < 1);
    for (const f of this.poofs) drawPoof(ctx, f.x, f.y - 36, t - f.t0, 92);

    // Things on their way through the air: a clear arc, a bit bigger at the top.
    for (const f of this.flights) {
      if (t < f.t0) continue; // not thrown yet
      const q = Math.min(1, Math.max(0, (t - f.t0) / f.dur));
      const to = f.to();
      const arc = Math.sin(Math.PI * q);
      this.drawItem(f.item, f.from.x + (to.x - f.from.x) * q, f.from.y + (to.y - f.from.y) * q - arc * 48, (1.2 + arc * 0.5) * (f.scale ?? 1), this.heldFlip(f.item) !== this.p.flip);
    }

    // Come close to an animal you know and its name shows, on top of everything that stands in the way.
    this.g.animals.forEach((a, i) => {
      if (!s.animals.includes(a.id) || !this.visible(a.id, a.at)) return;
      const pos = this.animalAt(a, i);
      const alpha = Math.min(1, (PET_NEAR - dist(this.p.x, this.p.y, pos.x, pos.y)) / 36);
      if (alpha <= 0) return;
      const label = s.names[a.id] ?? this.animalInfo(a.id).name;
      const ly = pos.y - pos.lift - animalH(a) - 18;
      ctx.globalAlpha = alpha;
      ctx.font = "600 16px 'Fredoka Variable', sans-serif";
      const lw = ctx.measureText(label).width + 20;
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(pos.x - lw / 2, ly - 13, lw, 26, 13);
      ctx.fill();
      ctx.stroke();
      // A little point under the label, so it is clear whose name it is.
      ctx.beginPath();
      ctx.moveTo(pos.x - 6, ly + 12);
      ctx.lineTo(pos.x, ly + 19);
      ctx.lineTo(pos.x + 6, ly + 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(pos.x - 5, ly + 11, 10, 3.2);
      ctx.fillStyle = INK;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, pos.x, ly + 1);
      ctx.globalAlpha = 1;
    });

    // "+1" with a leaf, floating up from a good deed.
    for (const plus of this.pluses) {
      const q = (t - plus.t0) / 1.3;
      const py = plus.y - q * 46;
      ctx.globalAlpha = Math.min(1, (1 - q) * 3);
      this.sprite('point', plus.x + 20, py + 14, 28, { shadow: false });
      ctx.font = "700 26px 'Fredoka Variable', sans-serif";
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#fff';
      ctx.fillStyle = '#2f9e4f';
      ctx.strokeText(`+${plus.n}`, plus.x + 4, py);
      ctx.fillText(`+${plus.n}`, plus.x + 4, py);
      ctx.globalAlpha = 1;
    }

    // Smoke, smog and sparkles float above everything.
    this.puffs.forEach((f) =>
      this.sprite('smoke', f.x, f.y, 46 * (f.size + f.age * 0.35), { shadow: false, alpha: Math.min(1, f.age * 2) * Math.max(0, 1 - f.age / 5) * 0.9 }),
    );
    if (h < 0.98 && th.smog) {
      // The clouds of smog leave one by one as the island heals, so every job clears a bit of sky.
      const CLOUDS = 8;
      for (let i = 0; i < CLOUDS; i++) {
        const left = Math.min(1, Math.max(0, ((1 - h) - i / CLOUDS) * CLOUDS));
        if (left <= 0) continue;
        const x = ((i * 337 + t * (10 + i * 2)) % (this.g.w + 400)) - 200;
        const y = 180 + ((i * 523) % (this.g.h - 360));
        if (inView(x, y, 200)) this.sprite('smoke', x, y, 150 + (i % 3) * 40, { shadow: false, alpha: 0.3 * left });
      }
    }
    if (this.shown >= 99.5) {
      // The healed island's rainbow stands in the sea next to the pier (the boat is on the other side),
      // so it is part of the island and never sits on a house or a tree. Tap it and it bounces.
      const r = this.rainbowAt();
      if (inView(r.x, r.y - RAINBOW_H / 2, 200)) {
        const w = this.wob('rainbow');
        const since = this.appeared.get('rainbow') ?? (this.appeared.set('rainbow', t), t);
        this.sprite('g-rainbow', r.x, r.y, RAINBOW_H, {
          shadow: false, alpha: 0.9, rot: w.rot, lift: w.lift, scale: this.pop(since, 1) * w.scale,
        });
      }
    }
    this.sparks.forEach((k) => {
      const q = 1 - k.age / k.life;
      ctx.fillStyle = k.colour;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.save();
      ctx.translate(k.x, k.y);
      ctx.rotate(k.age * 6);
      ctx.beginPath();
      const r = 7 * q + 2;
      for (let i = 0; i < 8; i++) {
        const rr = i % 2 ? r * 0.42 : r;
        ctx.lineTo(Math.cos((i * Math.PI) / 4) * rr, Math.sin((i * Math.PI) / 4) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // The weather, over the whole screen but under the arrow and the buttons.
    if (this.wx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const fadeIn = fadeOf(this.wxPrev, this.wx, t - this.wxAt);
      const scene = {
        ctx, vw: this.vw, vh: this.vh, ox: cam.x * z, oy: cam.y * z, zoom: z, t,
        sprite: (id: string, sx: number, sy: number, size: number, alpha: number, rot?: number) =>
          this.sprite(id, sx, sy, size, { shadow: false, alpha, rot }),
      };
      // Smog is as thick as the island is sick: it thins out with every step you do.
      const thick = (kind: Wx) => (kind === 'smog' ? 0.15 + 0.85 * (1 - h) : 1);
      if (this.wxPrev && fadeIn < 1) drawWeather(this.wxPrev, (1 - fadeIn) * thick(this.wxPrev), scene);
      drawWeather(this.wx, fadeIn * thick(this.wx), scene);
      ctx.globalAlpha = 1;
      ctx.setTransform(dpr * z, 0, 0, dpr * z, -cam.x * dpr * z, -cam.y * dpr * z);
    }

    // The yellow arrow: above the goal when it is on screen; when it is not, it circles the kid,
    // pointing the way (at the screen edge it would hide behind the menus and buttons).
    const goal = s.started && !this.dialog && !this.finished ? (this.droppedGoal() ?? this.target()) : null;
    if (goal && dist(this.p.x, this.p.y, goal.x, goal.y) > 95) {
      const bounce = Math.sin(t * 5) * 5;
      const sx = (goal.x - cam.x) * z;
      const sy = (goal.y - cam.y) * z;
      const margin = 46;
      const onScreen = sx > margin && sx < this.vw - margin && sy - goal.h * z > 150 && sy < this.vh - 60;
      if (onScreen) {
        // A whole group (the bins) gets no arrow on top: it would look like "drop it here".
        if (!goal.wide) drawArrow(ctx, goal.x, goal.y - goal.h - 20 + bounce, Math.PI / 2, 1.1);
      } else {
        const kx = this.p.x;
        const ky = this.p.y - KID / 2;
        const angle = Math.atan2(goal.y - goal.h / 2 - ky, goal.x - kx);
        const reach = KID * 0.8 + bounce * 0.6;
        drawArrow(ctx, kx + Math.cos(angle) * reach, ky + Math.sin(angle) * reach, angle, 0.7);
      }
    }

    // Screen space: smog over everything, then Bo's tip and the joystick.
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (h < 0.99) {
      ctx.fillStyle = `rgba(${th.haze.join(',')},${th.hazeMax * (1 - h)})`;
      ctx.fillRect(0, 0, this.vw, this.vh);
    }
    this.showTip(t);
    const j = this.joy;
    if (j && j.moved) {
      const jx = j.x - j.ox;
      const jy = j.y - j.oy;
      const len = Math.hypot(jx, jy) || 1;
      const reach = Math.min(44, len);
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(255,255,255,.75)';
      ctx.fillStyle = 'rgba(255,255,255,.22)';
      ellipse(ctx, j.ox, j.oy, 54, 54);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      ellipse(ctx, j.ox + (jx / len) * reach, j.oy + (jy / len) * reach, 24, 24);
      ctx.fill();
    }
  }

  /**
   * The bars, panels and buttons that lie over the game, in the canvas's own points with a little air
   * around them, measured a few times a second: Bo's tip stays clear of them, whatever the screen,
   * the language or the job at hand makes of them.
   */
  protected hudBoxes(): { x: number; y: number; w: number; h: number }[] {
    if (this.time >= this.hudAt && this.time - this.hudAt < 0.25) return this.hudSeen;
    this.hudAt = this.time;
    const c = this.canvas.getBoundingClientRect();
    const sx = this.vw / (c.width || 1);
    const sy = this.vh / (c.height || 1);
    const air = 6;
    this.hudSeen = [...(this.canvas.parentElement?.querySelectorAll(HUD_PARTS) ?? [])]
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.width > 0 && r.height > 0)
      .map((r) => ({ x: (r.left - c.left) * sx - air, y: (r.top - c.top) * sy - air, w: r.width * sx + air * 2, h: r.height * sy + air * 2 }));
    return this.hudSeen;
  }

  /**
   * Bo's tip as a speech bubble with his face in it, pointing at its goal: above the yellow arrow, or
   * under the thing when there is no room above. With the goal out of sight (or no goal at all) it waits
   * at the top of the screen, without a point (the arrow around the kid shows the way); without `dock`
   * it is then left out. `dots`: which page this is, of how many. True when it was drawn.
   */
  protected drawTip(
    text: string, goal: { x: number; y: number; h: number; wide?: boolean } | null, age: number,
    dock: boolean, dots: readonly [number, number] | null,
  ): boolean {
    const ctx = this.ctx;
    const z = this.zoom;
    const k = this.ui;
    const edge = 12;
    const pad = 11 * k;
    const face = 46 * k;
    const gap = 9 * k;
    const lh = 22 * k;
    const tail = 13 * k;
    ctx.save();
    ctx.font = `800 ${17 * k}px 'Nunito Variable', sans-serif`;
    // What is on the screen already and may not be covered: the bars, panels and buttons that lie over
    // the game (see hudBoxes), and the kid, who stays in sight too.
    const kx = (this.p.x - this.cam.x) * z;
    const ky = (this.p.y - this.cam.y) * z;
    const taken = [...this.hudBoxes(), { x: kx - 30 * z, y: ky - (KID + 8) * z, w: 60 * z, h: (KID + 8) * z }];
    const hits = (x: number, y: number, w: number, h: number, r: { x: number; y: number; w: number; h: number }) =>
      x < r.x + r.w && x + w > r.x && y < r.y + r.h && y + h > r.y;
    const free = (x: number, y: number, w: number, h: number) =>
      x >= edge && x + w <= this.vw - edge && y >= edge && y + h <= this.vh - edge && !taken.some((r) => hits(x, y, w, h, r));
    /** Every place to try from left to right: the one asked for, and just clear of each thing in the way. */
    const beside = (x: number, w: number) => [x, ...taken.flatMap((r) => [r.x - w - 1, r.x + r.w + 1])];

    const mid = goal ? (goal.x - this.cam.x) * z : 0;
    // A group (the bins) has no arrow on top; one thing has, and the bubble goes above it.
    const over = goal ? (goal.y - goal.h - (goal.wide ? 6 : 52) - this.cam.y) * z : 0;
    const under = goal ? (goal.y + 18 - this.cam.y) * z : 0;
    // The dots under the words: one for every page.
    const dotsH = dots ? 11 * k : 0;

    /** The words in lines of at most `room` wide, and the bubble that holds them. */
    const shape = (room: number) => {
      const lines: string[] = [];
      let line = '';
      for (const word of text.split(' ')) {
        const longer = line ? `${line} ${word}` : word;
        if (line && ctx.measureText(longer).width > room) {
          lines.push(line);
          line = word;
        } else line = longer;
      }
      lines.push(line);
      const w = pad * 2 + face + gap + Math.max(...lines.map((l) => ctx.measureText(l).width));
      return { lines, w, hgt: pad * 2 + Math.max(face, lines.length * lh + dotsH) };
    };
    // A wide bubble when there is room for it, a narrow one with more lines in a tight corner.
    // A long page gets a wider bubble instead of a tall one.
    const long = text.split(' ').length > 9;
    const full = Math.min((long ? 300 : 230) * k, this.vw - edge * 2 - pad * 2 - face - gap);
    const shapes = [shape(full), shape(Math.min(full, (long ? 200 : 140) * k))];

    // The point starts on the straight part of the bubble's edge and may lean over to a goal at the side of the screen.
    const inset = 26 * k;
    const lean = 38 * k;
    /** Above the goal or under it: straight over it if that can be, else slid sideways as little as needed, as long as its point still reaches the goal. */
    const place = (b: (typeof shapes)[number], down: boolean, ax: number) => {
      const y = down ? under + tail : over - tail - b.hgt;
      const ideal = Math.min(this.vw - edge - b.w, Math.max(edge, ax - b.w / 2));
      const x = beside(ideal, b.w)
        .filter((x) => ax > x + inset - lean && ax < x + b.w - inset + lean && free(x, y, b.w, b.hgt))
        .sort((p, q) => Math.abs(p - ideal) - Math.abs(q - ideal))[0];
      return x === undefined ? null : { x, y, down, ax, b };
    };
    // A group can be pointed at anywhere along its row: its middle, or else the end nearest the kid.
    const ends = [1, 2, 3].map((n) => mid + Math.sign(kx - mid) * n * 45 * z);
    const points = goal?.wide ? [mid, ...ends, ...ends.map((e) => 2 * mid - e)] : [mid];
    // Above the goal first, where the eye goes; under it only when neither bubble fits there.
    let spot = null as ReturnType<typeof place>;
    for (const down of goal ? [false, true] : []) for (const b of shapes) for (const at of points) spot ??= place(b, down, at);
    const ax = spot?.ax ?? mid;
    const pointed = spot !== null;
    const below = spot?.down ?? false;
    const ay = below ? under : over;
    // Nowhere to point from: the first free place from the top of the screen down, in the middle if
    // that can be, and the wide bubble if that fits anywhere. Never over the goal itself (the bins,
    // right under the top of the screen).
    let rest: { x: number; y: number; b: (typeof shapes)[number] } | null = null;
    if (!spot && dock) {
      const half = (goal?.wide ? 190 : 40) * z;
      const own = goal && { x: mid - half, y: over, w: half * 2, h: under - over };
      for (const b of shapes) {
        for (let y = edge, found = false; !found && y < this.vh * 0.5; y += 8 * k) {
          const x = beside((this.vw - b.w) / 2, b.w).find((x) => free(x, y, b.w, b.hgt) && !(own && hits(x, y, b.w, b.hgt, own)));
          found = x !== undefined;
          // The narrow one only when it can sit a good deal higher (on a phone, beside the buttons).
          if (x !== undefined && (!rest || y < rest.y - 100 * k)) rest = { x, y, b };
        }
      }
    }
    const put = spot ?? rest;
    if (!put) {
      ctx.restore();
      return false;
    }
    const { lines, w, hgt } = put.b;
    const x0 = put.x;
    const y0 = put.y;
    this.tipBox = { x: x0, y: y0, w, h: hgt, pages: dots?.[1] ?? 1 };

    // It pops in, growing from its point, and then bobs a little.
    const q = Math.min(1, age / 0.22);
    const grow = 1 - (1 - q) * (1 - q) * (1 - q);
    const ox = pointed ? ax : x0 + w / 2;
    const oy = pointed ? ay : y0;
    ctx.translate(ox, oy + Math.sin(age * 2.6) * 2.5 * k);
    ctx.scale(grow, grow);
    ctx.translate(-ox, -oy);
    ctx.globalAlpha = q;

    ctx.fillStyle = '#fffaf0';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3 * k;
    ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(20,40,60,.25)';
    ctx.shadowOffsetY = 4 * k;
    ctx.beginPath();
    ctx.roundRect(x0, y0, w, hgt, 18 * k);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.stroke();
    if (pointed) {
      const base = below ? y0 : y0 + hgt;
      ctx.beginPath();
      const bx = Math.min(x0 + w - inset, Math.max(x0 + inset, ax));
      ctx.moveTo(bx - 10 * k, base);
      ctx.lineTo(ax, ay);
      ctx.lineTo(bx + 10 * k, base);
      ctx.fill();
      ctx.stroke();
      // The point is one shape with the bubble: no line between them.
      ctx.fillRect(bx - 8.5 * k, base - 2 * k, 17 * k, 4 * k);
    }
    const img = this.imgs.get(PORTRAITS.bo);
    if (img?.naturalWidth) {
      const fw = (face * img.naturalWidth) / img.naturalHeight;
      ctx.drawImage(img, x0 + pad + (face - fw) / 2, y0 + (hgt - face) / 2, fw, face);
    }
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const tx = x0 + pad + face + gap;
    const ty = y0 + (hgt - dotsH) / 2 - ((lines.length - 1) * lh) / 2;
    lines.forEach((l, i) => ctx.fillText(l, tx, ty + i * lh + 1));
    if (dots) {
      const dy = y0 + hgt - pad - 2 * k;
      for (let i = 0; i < dots[1]; i++) {
        ctx.globalAlpha = q * (i === dots[0] ? 1 : 0.25);
        ellipse(ctx, tx + (4 + i * 13) * k, dy, 3.5 * k, 3.5 * k);
        ctx.fill();
      }
    }
    ctx.restore();
    return true;
  }

  /** Rings on the ground for the mouse: around the thing it points at, and where the player is walking to. */
  protected drawPointing(pulse: number) {
    const ctx = this.ctx;
    const a = this.hover;
    const m = this.mouse;
    const g = this.goal;
    // Somebody pointed at, or walked to for a chat, gets an outline when they are drawn.
    const person = a && this.isPerson(a) ? a : g?.person && this.want && !a ? g.person : null;
    lightPerson(ctx, person, pulse);
    const ring = (x: number, y: number, tall: number, half?: number, flat?: number) => {
      const wide = (half !== undefined ? half + 8 : Math.min(62, Math.max(30, tall * 0.42))) + pulse * 4;
      ctx.strokeStyle = 'rgba(31,51,80,.3)';
      ctx.lineWidth = 8;
      // A wide thing gets a flatter ring, so it stays at its feet instead of climbing up its front.
      ellipse(ctx, x, y - 2 - this.groundLift(x, y), wide, flat !== undefined ? flat + pulse * 2 : Math.min(wide * 0.4, 30));
      ctx.stroke();
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 4.5;
      ctx.stroke();
    };
    if (g && g.tall !== undefined && this.want) {
      // On the way to a thing that was clicked or tapped: it keeps its ring until you get there.
      if (!(a && this.want === keyOf(a))) {
        if (g.person) {
          // Lit up when drawn (lightPerson).
        } else if (g.zone) ring(g.zone.x, g.zone.y, 0, g.zone.rx, g.zone.ry + 8);
        else if (g.pic?.art === 'boat-world') {
          // Its glow is drawn with the boat, under it.
        } else if (!(g.pic && this.drawGlow(g.pic, pulse))) ring(g.x, g.y, g.tall, g.wide);
      }
    } else if (g) {
      // Walking somewhere: rings close in on the place, like ripples running backwards.
      for (const shift of [0, 0.5]) {
        const q = (this.time * 1.5 + shift) % 1;
        ctx.strokeStyle = `rgba(255,255,255,${0.15 + q * 0.7})`;
        ctx.lineWidth = 3;
        ellipse(ctx, g.x, g.y - this.groundLift(g.x, g.y), 26 - q * 18, 11 - q * 7.5);
        ctx.stroke();
      }
    }
    if (a) {
      const hit = a.isle?.hit;
      const zone = a.isle?.zone;
      const tall = this.tallOf(a);
      const half = this.wideOf(a, tall);
      const pic = this.pointPic(a);
      if (this.isPerson(a)) {
        // Lit up when drawn (lightPerson).
      } else if (zone) ring(zone.x, zone.y, 0, zone.rx, zone.ry + 8);
      else if (hit) {
        if (!(pic && this.drawGlow(pic, pulse))) ring(hit.x, hit.y, hit.tall, hit.wide);
      } else if (a.kind === 'boat' && pic) {
        // Its glow is drawn with the boat, under it.
      } else if (!(pic && this.drawGlow(pic, pulse))) ring(a.x, a.y, tall, half > 58 ? half : undefined);
    } else if (this.hoverWalk && m && !g) {
      const at = this.toWorld(m.x, m.y);
      ctx.strokeStyle = 'rgba(255,255,255,.8)';
      ctx.lineWidth = 3;
      ellipse(ctx, at.x, at.y, 17 + pulse * 2, 7 + pulse);
      ctx.stroke();
    }
  }

  /** Island: what lies flat on the ground: planting places and the rings around things to pick up. */
  protected drawFlat(inView: (x: number, y: number, pad?: number) => boolean, pulse: number) {
    const ctx = this.ctx;
    const s = this.s;
    // A thing that is still in the air has not arrived yet: show the step before.
    const spotStage = (i: number) => s.spots[i] - (this.landing(`spot-${i}`) ? 1 : 0);
    M.SPOTS.forEach(([x, y], i) => inView(x, y) && drawSpot(ctx, x, y, spotStage(i), pulse));
    if (s.carry?.kind === 'litter') {
      // Carrying litter: all four bins light up, because choosing is up to you.
      ctx.strokeStyle = `rgba(255,255,255,${0.5 + pulse * 0.4})`;
      ctx.lineWidth = 4;
      for (const b of M.BINS) {
        ellipse(ctx, b.x, b.y - 2, 38 + pulse * 4, 14 + pulse * 2);
        ctx.stroke();
      }
    }
    M.LITTER.forEach((l) => {
      if (s.picked.includes(l.id) || !inView(l.x, l.y)) return;
      ctx.strokeStyle = `rgba(255,255,255,${0.45 + pulse * 0.4})`;
      ctx.lineWidth = 3;
      ellipse(ctx, l.x, l.y - 2, 26 + pulse * 3, 11 + pulse * 1.5);
      ctx.stroke();
    });
    s.strays.forEach((l) => {
      if (!inView(l.x, l.y) || this.tumbling(l)) return;
      ctx.strokeStyle = `rgba(255,255,255,${0.45 + pulse * 0.4})`;
      ctx.lineWidth = 3;
      ellipse(ctx, l.x, l.y - 2, 26 + pulse * 3, 11 + pulse * 1.5);
      ctx.stroke();
    });
  }

  /** Island: everything that stands up: buildings, trees, bins, people. */
  protected drawThings(
    add: (x: number, y: number, draw: () => void) => void,
    seeThrough: (x: number, y: number, size: number) => number,
    pulse: number,
  ) {
    const ctx = this.ctx;
    const s = this.s;
    const t = this.time;
    const spotStage = (i: number) => s.spots[i] - (this.landing(`spot-${i}`) ? 1 : 0);
    const wob = (key: string) => {
      const w = this.wob(key);
      return { rot: w.rot || undefined, lift: w.lift || undefined, scale: w.scale };
    };
    M.HOUSES.forEach(([x, y], i) =>
      add(x, y, () => {
        this.sprite('house', x, y, 150, { base: 0.12, alpha: seeThrough(x, y, 150), ...wob(`house:${i}`) });
      }),
    );
    add(M.FACTORY.x, M.FACTORY.y, () => {
      // The coal plant is painted without smoke: while it runs, the puffs come out of its chimney.
      this.sprite('kolencentrale', M.FACTORY.x, M.FACTORY.y, 215, { base: 0.1, alpha: seeThrough(M.FACTORY.x, M.FACTORY.y, 215), ...wob('factory') });
      if (s.factoryOff) this.drawTick(M.FACTORY.x + 62, M.FACTORY.y - 150, pulse);
    });
    add(M.LEVER.x, M.LEVER.y, () => {
      const w = this.wob('lever');
      ctx.save();
      ctx.translate(M.LEVER.x, M.LEVER.y);
      ctx.rotate(w.rot);
      this.drawSwitch(0, 0, this.leverShown);
      ctx.restore();
    });
    M.TREES.forEach((tr, i) => add(tr.x, tr.y, () => this.sprite(tr.art, tr.x, tr.y, 132, { alpha: seeThrough(tr.x, tr.y, 132), ...wob(`tree:${i}`) })));
    add(M.SHED.x, M.SHED.y, () => {
      this.sprite('workshop', M.SHED.x, M.SHED.y, 170, { alpha: seeThrough(M.SHED.x, M.SHED.y, 170), ...wob('shed') });
      if (this.millsDone() === M.MILLS.length) this.drawTick(M.SHED.x + 52, M.SHED.y - 150, pulse);
    });
    M.STUMPS.forEach(([x, y], i) => add(x, y, () => this.sprite('stump', x, y + 4, SIZE.stump, wob(`stump:${i}`))));
    M.BINS.forEach((b) =>
      add(b.x, b.y, () => {
        const active = this.near?.kind === 'throw' && this.near.bin === b.id;
        // The bin gives a little gulp when something lands in it.
        const gulp = (t - (this.arrive.get(`bin-${b.id}`) ?? -9)) / 0.3;
        const swallow = gulp > 0 && gulp < 1 ? Math.sin(Math.PI * gulp) * 0.2 : 0;
        this.sprite(`bin-${b.id}`, b.x, b.y, SIZE.bin, { scale: (active ? 1.12 : 1) + swallow + this.wob(`bin:${b.id}`).scale - 1 });
        const label = this.t.sorting.bins[b.id];
        ctx.font = "600 15px 'Fredoka Variable', sans-serif";
        const w = ctx.measureText(label).width + 16;
        ctx.fillStyle = '#fff';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(b.x - w / 2, b.y + 8, w, 22, 11);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, b.x, b.y + 20);
      }),
    );
    M.LITTER.forEach((l, i) => {
      if (s.picked.includes(l.id)) return;
      add(l.x, l.y, () => this.sprite(l.item, l.x, l.y + 6, SIZE.litter, { rot: ((i % 5) - 2) * 0.12, lift: pulse * 2 }));
    });
    s.strays.forEach((l) => {
      // Blown in by the wind: it tumbles over the grass, with a few hops, until it lies still.
      const u = this.tumbling(l);
      const rest = ((l.x + l.y) % 5 - 2) * 0.12;
      if (u === null) {
        add(l.x, l.y, () => this.sprite(l.item, l.x, l.y + 6, SIZE.litter, { rot: rest, lift: pulse * 2 }));
        return;
      }
      const ease = 1 - (1 - u) ** 2;
      const x = l.x - (1 - ease) * 260;
      const hop = Math.abs(Math.sin(u * Math.PI * 3)) * (1 - u) * 46;
      add(x, l.y, () => this.sprite(l.item, x, l.y + 6, SIZE.litter, { rot: rest - (1 - ease) * 9, lift: hop }));
    });
    add(M.NURSERY.x, M.NURSERY.y, () => this.sprite('crate', M.NURSERY.x, M.NURSERY.y + 6, SIZE.crate, wob('nursery')));

    s.spots.forEach((_, i) => {
      const n = spotStage(i);
      if (n < PLANTED) return;
      const [x, y] = M.SPOTS[i];
      add(x, y, () => {
        if (n < WATERED) {
          // Planted but still dry: it droops and asks for water.
          this.sprite('g-sprout', x, y + 4, 28, { shadow: false, rot: -0.25 });
          drawThirst(ctx, x + 16, y - 40 - pulse * 4);
          return;
        }
        // Watered: first the sprout stretches, then it slowly becomes a tree.
        const age = this.grown.has(i) ? t - this.grown.get(i)! : GROW_TIME;
        const sprout = GROW_TIME * 0.25;
        if (age < sprout) {
          this.sprite('g-sprout', x, y + 4, 28 + (age / sprout) * 18, { shadow: false, rot: Math.sin(t * 5) * 0.05 });
        } else {
          const size = Math.min(1, 0.3 + (0.7 * (age - sprout)) / (GROW_TIME - sprout));
          // A little below the middle of the earth, so the trunk stands in the patch and not on its far edge.
          const foot = y + 3 + 5 * size;
          this.sprite(i % 2 ? 'tree' : 'g-pine', x, foot, 132, { scale: size, alpha: seeThrough(x, foot, 132 * size), rot: this.wob(`spot:${i}`).rot });
        }
      });
    });
    M.MILLS.forEach(([x, y], i) =>
      add(x, y, () => {
        // A windmill goes up part by part: pole, dynamo, blades. Then it starts to turn.
        const since = this.raised.get(i);
        const going = since === undefined ? 1 : (t - since) / RISE;
        const stage = s.mills[i] < 1 || going < 0 ? 0 : Math.min(3, 1 + Math.floor(going * 3));
        drawMill(ctx, x, y, stage, t + i * 0.7 + this.wob(`mill:${i}`).spin, going >= 1);
        if (stage === 0 && s.mills[i] < 1) this.drawSecret(x, y, i);
        if (stage === 0 && s.mills[i] < 1 && this.workshopOpen() && s.carry?.kind === 'kit') {
          // Carrying a kit: the free building places light up.
          ctx.strokeStyle = `rgba(255,255,255,${0.5 + pulse * 0.4})`;
          ctx.lineWidth = 4;
          ellipse(ctx, x, y, 34 + pulse * 4, 13 + pulse * 2);
          ctx.stroke();
        }
      }),
    );
    M.FLOWERS.forEach((f, i) => {
      const key = `f${i}`;
      if (s.wild.includes(i) || !this.visible(key, f.at)) return;
      add(f.x, f.y, () =>
        this.sprite(f.art, f.x, f.y, plantH(f.art), { scale: this.pop(this.appeared.get(key)!), rot: Math.sin(t * 1.5 + i) * 0.05 }),
      );
    });
    // Oma stands in her shop (drawShop).
    M.NPCS.filter((n) => n.id !== 'oma').forEach((n) =>
      add(n.x, n.y, () => drawPerson(ctx, n.x, n.y, LOOKS[n.id], poseOf(n, t))),
    );
  }
}

/**
 * Talk after a finished task, as at most `max` bubbles: each group (what you did, the cleaner air,
 * the next task) becomes one longer bubble, so children don't have to click through six short ones.
 */
export function bubbles(groups: readonly (readonly string[])[], max = 3): string[] {
  const out = groups.filter((g) => g.length > 0).map((g) => g.join(' '));
  while (out.length > max) out.splice(out.length - 2, 2, `${out[out.length - 2]} ${out[out.length - 1]}`);
  return out;
}

/** A long welcome split into two groups of about equal size, so it fills two bubbles instead of one huge one. */
export function halves(lines: readonly string[]): string[][] {
  const cut = Math.ceil(lines.length / 2);
  return [lines.slice(0, cut), lines.slice(cut)];
}
