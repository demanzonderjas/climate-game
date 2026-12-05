import { fmt, type Strings } from '../i18n';
import { grade, patience } from '../state/age';
import { need } from './isles/text';
import { hold as hum, play, voice, type SoundName } from '../lib/sound';
import { ellipse, INK, mix, type Look, type Pose } from './draw';
import { dollTall, drawPerson, faceOf, rideHand } from './doll';
import { bubbles, dist, POUR, type Carry, type StreamLook, type Circle, type Held, type Hud, type Inter, type Offer, type Place, type Poke } from './engine';
import { IsleEngine } from './isle';
import { BARROW_VIEWS, barrowView } from './barrow';
import { freshJob, puzzlesDone } from './isles/progress';
import type { FarmDef, FarmJob, FarmTask, FarmText, IsleDef, Pen } from './isles/types';
import type { Style } from './looks';
import { SIZE } from './sizes';
import { BEAST_ART, BEAST_H, BEASTS, BUTCHER_H, CRATE, CRATE_H, DOOR, HENS, INSIDE, MEAT, OUT_GAP, PIGS, SHOP_DOOR, SLAUGHTER_H, WALK_IN, type Beast } from './butcher';
import { randomLook } from './walkers';
import { endTrip, letOut, startTrip, stepTrip, tripCarry, type Trip } from './trip';
import { drawWaitRing } from './render/waitRing';
import { GROWS_HERE } from './foodTrips';
import { scurry, type TagRules } from './tag';

// The farm on Boereneiland. Everything here keeps going by itself, like the traffic on Stadseiland:
//
//   beds       every bed is hard and dry, ploughed (the tractor), or ploughed with compost. Something sown
//              grows only while it has water: it dries out over time, the rain fills it up, a can of
//              water from the rain barrel too. Compost makes it grow faster; aphids and a bird on the
//              seeds slow it down. Ripe crops are picked and go to the market crates (wheat to the mill
//              first, the flour to Anna's kitchen, which gives bread). After that the bed can be sown again.
//   tractor    once Bram gave you the key you can drive it anywhere; over a hard bed it ploughs it.
//   animals    hens walk about the coop and lay eggs, sheep graze in the meadow, the cows stand in the
//              stable until you lead them out with a bucket of clover. Cows burp (methane).
//   market     on market day customers come to the stall: they want things, and you work out the price.
//
// The jobs (FarmJob) only count; what they count is decided here. What the farm looks like is saved in
// IsleState.farm, so the beds keep growing where you left them.

/** A crop: what grows in the bed, what you pick, how tall it gets and how long it takes (seconds with water). */
export const CROPS: Record<string, { plant: string; item: string; h: number; secs: number }> = {
  wortel: { plant: 'veld-wortel', item: 'carrot', h: 54, secs: 45 },
  sla: { plant: 'veld-sla', item: 'sla', h: 40, secs: 35 },
  tomaat: { plant: 'veld-tomaat', item: 'tomaat', h: 76, secs: 60 },
  aardappel: { plant: 'veld-aardappel', item: 'aardappel', h: 62, secs: 50 },
  bonen: { plant: 'veld-bonen', item: 'bonen', h: 84, secs: 55 },
  tarwe: { plant: 'g-wheat', item: 'schoof', h: 72, secs: 50 },
  pompoen: { plant: 'g-pumpkin', item: 'pompoen', h: 58, secs: 70 },
  aardbei: { plant: 'g-strawberry', item: 'aardbeien', h: 46, secs: 45 },
};

/** What things cost at the market, in coins. */
export const PRICES: Record<string, number> = {
  carrot: 1, sla: 2, tomaat: 1, aardappel: 1, bonen: 2, pompoen: 3, aardbeien: 3, ei: 1, melk: 2, kaas: 4, brood: 3, 'g-apple': 1, peer: 1, kersen: 2,
  // Meat costs the most: an animal eats a lot of feed before it gives it.
  worst: 4, ham: 5, karbonade: 5, spek: 4, kippenpoot: 3, kipfilet: 4, biefstuk: 8, gehakt: 5, burger: 5,
};
/** From the cows: for sale only when you made it and brought it, like everything else, and few customers ask for it. */
const DAIRY = ['melk', 'kaas'];
/** Meat from the slaughterhouse: the same, only when you brought a crate of it to the stall. */
const MEATS = Object.values(MEAT).flat();
/** Milk, cheese and meat: few customers want them. */
const RARE = [...DAIRY, ...MEATS];
/** How often a customer who could buy dairy or meat picks it all the same: most come for the vegetables, fruit, eggs and bread. */
const DAIRY_ODDS = 0.2;
/** How often a customer asks for milk, cheese or meat the stall does not have: you can tell them to try vegetables. */
const DAIRY_ASK = 0.12;
/** Seconds of play before a baby animal is grown up (and can be milked, or go to the slaughterhouse). */
const GROW_UP = 240;
/** How a thing for sale looks: an egg is just an egg (not the egg in its cup). */
export const picOf = (art: string) => (art === 'ei' ? 'ei-los' : art);
/** At most this many wishes wait on the order board at once. */
const MAX_ORDERS = 3;
/**
 * The orchard: which fruit grows on each tree (in the order of FarmDef.orchard), where it hangs in the
 * crown (as parts of the tree's height), and how many seconds a new one takes to ripen.
 */
const ORCHARD = ['g-apple', 'peer', 'kersen', 'g-apple', 'peer'];
const TREE_H = 140;
/**
 * The harbour (see FarmDef.harbour). The crane picture (havenkraan, 560 pixels square) stands on its legs at
 * picture x 131; its boom runs along picture y 145 from x 0 to 559, the trolley hangs under it at y 167, and
 * the steel stands on picture y 523.
 */
const CRANE_H = 330;
const CK = CRANE_H / 560;
const CRANE_LEGS = 131;
const CRANE_FOOT = 523;
/** How high the trolley runs, above the crane's feet; and how high a container is lifted. */
const TROLLEY = (CRANE_FOOT - 167) * CK;
const LIFTED = 140;
/** The ship (vrachtschip, 360 pixels): how tall it is drawn, and how high its deck of containers stands. */
const SHIP_H = 270;
const SHIP_DECK = (265 - 124) * (SHIP_H / 360);
/** A container (240 pixels, the steel 145 of them high) is drawn this tall, so it stands this high. */
const BOX_H = 70;
const BOX = BOX_H * (145 / 240);
const BOX_ART = ['container-rood', 'container-blauw', 'container-groen'];
/** At most this many containers wait on the quay; the ship brings this many each time. */
const STACK_MAX = 3;
const SHIP_LOAD = 4;
/** Where the ship goes when it is out of sight, and how long it sails in or out. */
const SHIP_FAR = 3300;
const SHIP_SAIL = 10;
/** The lift: trolley out, hook down, grab, up, trolley back, down, let go, up again (seconds from the start). */
const LIFT = { out: 1.4, down: 2.4, grab: 2.8, up: 3.8, back: 5.6, drop: 6.6, end: 7.4 };
/** Lorries: how many at most, how fast, how far apart, how far the way back lies beside the way there. */
const LORRIES = 3;
const LORRY_V = 80;
// Three lorries with this gap must fit on the loop (twice the road), or they wait for each other forever.
const LORRY_GAP = 150;
const LORRY_LANE = 55;
const LORRY_H = 125;
const smooth = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

/** The stable: a big barn, much taller than a person. `ST` scales what was measured at the old height (175). */
const STABLE_H = 280;
const ST = STABLE_H / 175;
const FRUIT_SPOTS: [number, number][] = [[-0.22, 0.62], [0.16, 0.72], [0.26, 0.52]];
const FRUIT_SECS = 25;
/** The runner ducks: how many, how tall their house is drawn, and how far they swim out on the pond (x, y). */
const DUCKS = 4;
const HOK_H = 92;
const DUCK_POND: [number, number] = [100, 42];
/**
 * Droppings: at most this many lie in the orchard at once (never more, the island is not a toilet), a new one
 * comes about this many seconds apart, and the manure bucket holds this many.
 */
const POO_MAX = 4;
const POO_SECS = 22;
const PAIL = 3;
/** The market stall, and its eight crates (two rows of four; see marktkraam-kisten), in the picture's 520 pixels. */
const STALL_H = 210;
/** A crate of the stall holds this many of its kind; when it is full, sell some before you bring more. */
const CRATE_MAX = 9;
/** What you really point at for each thing to do: its picture and how tall that is drawn (for how wide it is). */
const THING: Record<string, [string, number]> = {
  drive: ['trekker', 92], crate: ['marktkraam-kisten', STALL_H], stallfull: ['marktkraam-kisten', STALL_H], nosale: ['marktkraam-kisten', STALL_H],
  mill: ['molen', 270], flour: ['meel', 46], vat: ['kaasmakerij', 210], cheese: ['kaasmakerij', 210],
  heap: ['composthoop', 100], turn: ['composthoop', 100], scoop: ['composthoop', 100], slagerij: ['slagerij', BUTCHER_H],
  hok: ['eendenhok', HOK_H], hunt: ['eendenhok', HOK_H],
};
/** The crates: the back row first, then the front row. Each kind of food gets a crate of its own. */
const STALL_CRATES: [number, number][] = [
  [142, 262], [222, 262], [303, 262], [381, 262],
  [120, 334], [214, 334], [312, 334], [400, 334],
];
/** Which crate fills first: milk and cheese at the back right, then the front row, then the rest of the back. */
const CRATE_ORDER = [3, 2, 4, 5, 6, 7, 0, 1];

/** A bed is this big; its three plants stand this far apart. */
const BED = { w: 122, h: 66, gap: 36 };
/** How long a bed stays wet after watering, and how much faster compost makes things grow. */
const DRY_SECS = 70;
const COMPOST = 1.7;
/** The empty compost bucket. */
const BUCKET = 'compost-leeg';
/** How many things fit in the wheelbarrow. */
const BARROW = 3;
/** What a thing in the wheelbarrow can be taken out for, where it is needed (each just hands it over). */
const FROM_BARROW = new Set(['mill', 'bake', 'vat', 'heap', 'chemo']);
/** Pick-ups that can go into the wheelbarrow (by what they become), and the buttons that pick them up. */
const BARROW_TAKES = /^(egg|flour|bread|cheese|scrap-\d+|poison-\d+|crop-.*|fruit-.*)$/;
const BARROW_OPS: Record<string, string> = { egg: 'egg', flour: 'flour', bread: 'bread', scrap: 'scrap-0', takepoison: 'poison-0' };
/** How long filling the bucket at the heap takes, and how many clumps go in. */
const FILL = 1.6;
const FILL_CLUMPS = 5;
/** Compost pours onto a bed like water from the can, only dark and crumbly. */
const COMPOST_STREAM: StreamLook = { edge: 'rgba(43,29,20,.45)', main: '#6b4426', shine: 'rgba(170,120,75,.85)', drop: '#4a2f1a', ring: 'rgba(110,72,40,.7)', splash: '#5e3f27' };
/** A can of water is enough for this many beds. */
const CAN = 3;
/** How many beds one bag of seeds is good for. */
const SEEDS = 3;
/** Beds one shovel of compost is enough for: the whole field takes a few trips to the heap, not twelve. */
const SCOOP = 3;
/**
 * Catching ladybugs, a game of tag: they run out of the hotel and away from you, and you catch them by
 * running into them. `LADYBUGS` fill the jar; every bed with aphids gets `PER_BED` of them.
 */
const LADYBUGS = 8;
/** The beds the aphids come to (the aphid job's count: these first, then the poisons in the chemobox). */
const PEST_BEDS = 4;
/** The ladybugs on a bed: they hop on, eat the aphids one after another, then fly away (see drawHunt). */
const LICE = 6;
const HUNT_IN = 0.6;
const HUNT_GAP = 0.45;
const HUNT_EAT = HUNT_IN + 0.5 + (LICE - 1) * HUNT_GAP;
const HUNT_END = HUNT_EAT + 1;
const PER_BED = 2;
/**
 * Where they may run, around the hotel: the open grass between the beds above and the pens below,
 * so you can always get to them (left, right, up, down from the hotel).
 */
const ROAM = { left: 420, right: 520, up: 125, down: 55 };
/** How close you may come before they run, and how close is caught. */
const SCARE = 150;
const CATCH = 44;
/** World units per second: ambling, running away (a bit slower than you), and a startled hop. */
const BUG_WALK = 36;
const BUG_RUN = 140;
const BUG_HOP = 330;
const HOP = 0.45;
/** How big the jar is in your hands, next to other big things you carry. */
const JAR = 0.65;
/** Where the caught ladybugs sit in the empty jar, from the bottom up, as parts of the jar's height (see pot-leeg). */
const JAR_SPOTS: [number, number][] = [
  [-0.28, 0.9], [-0.07, 0.92], [0.13, 0.88], [-0.19, 0.74], [0.02, 0.76], [-0.3, 0.6], [-0.09, 0.6], [0.11, 0.62],
];
/** Seconds a bed may lie empty, once the harvest has begun, before the earth goes hard and wants the plough again. */
const HARDEN = 150;

/** The heap: four loads in, three turns, then it gives compost forever. */
const LOADS = 4;
const TURNS = 3;
const MILL_SECS = 3.5;
/**
 * The cheese dairy: the vat takes this many buckets of milk (of 10 litres each) for one cheese of 4 kilos,
 * and a cow you milked has milk again after this many seconds.
 */
const VAT = 4;
const MILK_SECS = 40;
/** The seat of the tractor, from the middle of its wheels on the ground (measured on `trekker` at 92 tall). */
/** Where the driver's hips go in `trekker`, as parts of its size: on the seat, in front of the backrest. */
const TRACTOR_SEAT: [number, number] = [0.3, 0.34];
/**
 * The steering wheel cut out of `trekker` (`trekker-steer`, by scripts/art/wheels.mjs): where that
 * picture sat, the middle of the wheel, and where the column comes out of the bonnet. Parts of its size.
 */
const STEER = {
  crop: { x: 0.4286, y: 0.1905, w: 0.1452, h: 0.1357 },
  center: [0.501, 0.256] as const,
  attach: [0.565, 0.311] as const,
};
/** The wheels in `trekker`, as parts of its size: middle and radius (found by scripts/art/wheels.mjs). */
const TRACTOR_WHEELS = [
  { x: 0.2526, y: 0.6276, r: 0.232 },
  { x: 0.8271, y: 0.733, r: 0.1266 },
];
const BAKE_SECS = 4;
/**
 * The seed cart (`zaadkar`, its shelves empty) and where the bags stand on it: measured on the picture
 * (520 across), as the middle of each bag's bottom. Front tray, middle shelf, top shelf.
 */
const CART_H = 240;
const SHELF: [number, number][] = [[85, 378], [150, 378], [215, 378], [140, 300], [205, 300], [265, 300], [175, 228], [250, 228]];
const BAG_H = 30;
/**
 * Sowing: you shake the bag over the bed and the seeds fly out to the three planting spots, one after another.
 * Spot k gets its seeds SOW_FIRST + k * SOW_GAP seconds after you start; each flight takes SOW_FLY.
 */
const SOW = 1.3;
const SOW_FIRST = 0.35;
const SOW_GAP = 0.3;
const SOW_FLY = 0.32;
/** How long pouring a can over a bed takes. */
/** A bird eats the seeds of one planting spot this often; three spots and the bed is empty. */
const PECK = 8;

/** `eaten`: which of the three planting spots a bird ate the seeds of (bits 1, 2, 4). */
type Bed = { soil: number; crop: string | null; grow: number; water: number; bugs: boolean; counted?: boolean; eaten?: number; bare?: number };
type FarmSave = {
  beds: Bed[];
  /** What lies in the market crates, by picture. */
  stock: Record<string, number>;
  key: boolean;
  heap: number;
  /** Cows out in the meadow. */
  cows: number;
  served: number;
  tractor: [number, number];
  /** Eggs lying in the coop. */
  eggs: [number, number][];
  /** Flour waiting at the mill, bread waiting at the kitchen. */
  flour: number;
  bread: number;
  /** The aphids came already. */
  pests: boolean;
  /** What lies in the wheelbarrow: anything you can carry, at most BARROW things. */
  barrow?: Carry[];
  /** Which poisons (FarmDef.poisons) went into the chemobox, as bits (the end of the aphid job). */
  chem?: number;
  /** Which of the compost scraps (FarmDef.scraps) are on the heap already, as bits. */
  scraps?: number;
  /** Fed the worms inside the compost heap at least once. */
  dove?: boolean;
  /** Ripe fruit hanging in each orchard tree (see ORCHARD). */
  fruit?: number[];
  /** Buckets of milk in the vat of the cheese dairy. */
  milk?: number;
  /** Cheeses made so far: each new one asks other questions in the dairy. */
  cheeses?: number;
  /**
   * Wishes on the order board: a customer asked for something the stall did not have. Once it lies in the
   * crates (`n` of it), they come back for it. `seed` makes the same person; `kind` is kid, adult or old.
   */
  orders?: Order[];
  /** Animals that went to the slaughterhouse (gone for good), and the crate of meat waiting there. */
  gone?: Record<Beast, number>;
  meat?: Beast | null;
  /** Animals born on the farm (when only one of a kind was left), and the ones still small. */
  born?: Record<Beast, number>;
  young?: Young[];
  /** What was ever sold at the market, by picture: in the lorry (Truck.tsx) it now comes from the island. */
  sold?: string[];
  /** Looked through the whole lorry and answered its question once. */
  truck?: boolean;
  /** The runner ducks: their house is open, they live in the orchard now, slug hunts played to the end. */
  ducks?: {
    open?: boolean;
    out?: boolean;
    hunts?: number;
    /** Droppings lying in the orchard (at most POO_MAX), and how many were brought to the compost heap. */
    poo?: [number, number][];
    manure?: number;
  };
};
type Order = { art: string; n: number; seed: number; kind: 'kid' | 'adult' | 'old'; name: string };

/** A baby animal, growing up: born when only one of its kind was left. */
type Young = { b: Beast; age: number };
type Walker = { x: number; y: number; tx: number; ty: number; wait: number; flip: boolean; peck: number; baby?: Young };
type Cow = Walker & { trail: [number, number][] };
/** Offers a button on the farm (see offers): where, how near, the op, its label, picture and height. */
type Spot = (x: number, y: number, range: number, op: string, label: string, art: string, tall: number, extra?: { i?: number; id?: string; done?: number; of?: number; person?: boolean }) => void;
/** A bird on a bed: it lands, then pecks up the seeds of one spot every PECK seconds until you chase it off. */
type Bird = { bed: number; t0: number; leave: number; flee: number; peck: number };
type Puff = { x: number; y: number; age: number; vx: number; big: number };
/** The container ship: sailing in, moored at the quay (with `load` containers still on board), sailing out, away. */
type Ship = { state: 'in' | 'moored' | 'out' | 'away'; t0: number; load: number };
/**
 * A lorry from the harbour, `s` along its loop: from the quay to the shop (0 to L) and back (L to 2L).
 * It waits `wait` seconds (loading, unloading); `parked` ones are not needed any more.
 */
type Lorry = { s: number; wait: number; loaded: boolean; parked: number; puff: number; honk: number };
export type Deal = {
  name: string;
  look: Look;
  items: { art: string; n: number; price: number }[];
  /** With change: the customer pays with this, you give back the rest. */
  pays?: number;
  coins: number[];
  level: number;
  /** The stall does not have (enough of) what they want: no sum, you tell them and it goes on the order board. */
  missing?: boolean;
  /** They come back for something they asked for earlier. */
  back?: boolean;
  /** What lies in the stall right now, to check against (only for `missing`). */
  stock?: Record<string, number>;
  /** They ask for milk or cheese that is not there: instead of a wish, you can tell them to try vegetables. */
  swap?: boolean;
};
type Customer = { x: number; y: number; look: Look; name: string; path: [number, number][]; state: 'come' | 'wait' | 'go'; deal: Deal | null; phase: number; flip: boolean; happy: number; kind: Order['kind']; seed: number; back?: boolean; bye?: boolean };

const fresh = (def: FarmDef): FarmSave => ({
  beds: def.beds.map(() => ({ soil: 0, crop: null, grow: 0, water: 0, bugs: false })),
  stock: {},
  key: false,
  heap: 0,
  cows: 0,
  served: 0,
  tractor: [...def.tractor] as [number, number],
  eggs: [],
  flour: 0,
  bread: 0,
  pests: false,
});

const inPen = (pen: Pen, x: number, y: number, pad = 0) => x > pen.x + pad && x < pen.x + pen.w - pad && y > pen.y + pad && y < pen.y + pen.h - pad;
const somewhere = (pen: Pen, pad = 30): [number, number] => [pen.x + pad + Math.random() * (pen.w - pad * 2), pen.y + pad + Math.random() * (pen.h - pad * 2)];
const tagOf = (what: string) => `farm:-1:${what}`;
/**
 * Ops you can do from the tractor seat; anything else and you climb off first. The ones that only say
 * why something can't be done yet (full hands, hard earth, no can, ...) keep you on the seat too.
 */
const SEATED = new Set(['full', 'hard', 'nosale', 'stallfull', 'needbucket', 'needcan', 'park', 'putback', 'plough', 'sow', 'water', 'fill', 'pick', 'crate', 'packet', 'mill', 'flour', 'spread', 'scoop', 'free', 'egg', 'shoo', 'bread', 'bake', 'heap', 'scrap', 'turn', 'ladybugs']);

export class FarmEngine extends IsleEngine {
  private fd: FarmDef;
  private f: FarmSave;
  private ft: FarmText;
  private driving = false;
  /** How far the tractor itself has driven (turns its wheels; walking past it does not). */
  private tractorRoll = 0;
  private lastRide = 0;
  private hens: Walker[] = [];
  private sheep: Walker[] = [];
  private grazing: Walker[] = [];
  private following: Cow[] = [];
  private birds: Bird[] = [];
  private methane: Puff[] = [];
  private exhaust: Puff[] = [];
  private ship: Ship = { state: 'moored', t0: 0, load: SHIP_LOAD };
  /** The container the crane is moving now (from `t0`), and the colours of those waiting on the quay. */
  private lift: { t0: number; art: string; back?: boolean } | null = null;
  private stack: string[] = ['container-blauw', 'container-rood'];
  private lorries: Lorry[] = [];
  private customers: Customer[] = [];
  private nextCustomer = 4;
  private nextEgg = 12;
  private nextBird = 25;
  /** Seconds until an animal near you calls again (see barnyard). */
  private nextCall = 8;
  private nextPuff = 0;
  private sails = 0;
  private grinding = -9;
  private baking = -9;
  private burpAt = -9;
  private birdTold = -99;
  private burpSay = '';
  /** The customer at the counter while the market screen is open. */
  private serving: Customer | null = null;
  private fieldGlow = 0;
  /** Watering a bed right now: which bed, from when, where the water lands, and how wet it was. */
  private pour: { bed: number; t0: number; from: number } | null = null;
  /** Sowing a bed right now, since when, and how many spots already got their seeds (for the puffs). */
  private sowing: { bed: number; t0: number; landed: number } | null = null;
  /** Beds where ladybugs are eating the aphids right now. */
  private hunts: { bed: number; t0: number; from: { x: number; y: number }; eaten: number }[] = [];
  /** The compost bucket being filled at the heap. */
  private filling: { t0: number } | null = null;
  /** Beds the compost in your hands is still enough for. */
  private scoopLeft = 0;
  /** How many beds the bag of seeds in your hands is still good for (0: a bag from an earlier visit, so full). */
  private seedLeft = 0;
  /** Ladybugs out of the hotel, running from you; `hop` is when a startled one last jumped away. */
  private loose: { x: number; y: number; dir: number; vx: number; side: number; hop: number; caught: boolean; got?: number }[] = [];
  /** Ladybugs still in the jar you carry. */
  private jarLeft = 0;
  /** The ladybug the arrow points at. */
  private aim = -1;
  /** Told already that an empty bed can be sown again. */
  /** Seconds until each orchard tree has a new ripe fruit. */
  private ripening: number[] = [];
  /** Little crumbs of earth jumping up where seeds land. */
  private crumbs: { x: number; y: number; vx: number; vy: number; t0: number }[] = [];
  /** When each bed last got water: its plants perk up. */
  private perked = new Map<number, number>();
  /** The pigs in the sty; the animal you lead to the slaughterhouse; the one walking in there right now. */
  private pigs: Walker[] = [];
  private led: { beast: Beast; w: Cow } | null = null;
  private inside: { beast: Beast; t0: number; x: number; y: number; flip: boolean; sent: number; heard?: number } | null = null;
  /** Ruud carrying the crate into his shop, and Anna the flour into her kitchen (trip.ts). */
  private ruudTrip: Trip | null = null;
  private annaTrip: Trip | null = null;
  /** The crate of meat is inside the butcher's, with Ruud (you handed it to him). */
  private meatIn = false;
  /** When each grazing cow was last milked; and which fact about milk and cheese is next. */
  private milkedAt = new Map<Walker, number>();
  private milkFact = 0;
  /** The cow being milked while the milking screen is open. */
  private milking: Walker | null = null;
  private vatFact = 0;
  /** The runner ducks (job 'eenden'), and the way you walked while they follow you. */
  /** `tree`: the orchard tree a duck is on its way to, to eat the slugs there (-1: none). */
  private ducks: (Walker & { follow: boolean; tree?: number })[] = [];
  /** Which orchard trees still have slugs on them (until the ducks ate them, right after they arrived). */
  private treeSlugs: boolean[] = [];
  private duckTrail: [number, number][] = [];
  /** Seconds until the slug hunt opens, once the ducks reached the trees. */
  private huntSoon = 0;
  /** The ducks are eating the slugs off the trees; the hunt opens once they are done. */
  private huntWait = false;
  /** Seconds until a duck leaves the next dropping. */
  private nextPoo = POO_SECS;

  constructor(
    canvas: HTMLCanvasElement, t: Strings, style: Style, onHud: (hud: Hud) => void, onPlace: (place: Place, animal?: string) => void,
    def: IsleDef, index: number,
  ) {
    super(canvas, t, style, onHud, onPlace, def, index);
    this.fd = def.farm!;
    this.ft = need(this.txt.farm, `isles.${def.id}.farm`);
    const saved = this.st.farm as FarmSave | undefined;
    // A save from the old Boereneiland (before the farm) counted other jobs: start the farm afresh.
    if (!saved) this.st.jobs = def.jobs.map((job) => freshJob(job));
    this.f = { ...fresh(this.fd), ...(saved ?? {}) };
    if (this.f.beds.length !== this.fd.beds.length) this.f.beds = fresh(this.fd).beds;
    // The tractor used to wait by the barn; now it waits at the edge of the field.
    if (this.f.tractor[0] === 1540 && this.f.tractor[1] === 960) this.f.tractor = [...this.fd.tractor] as [number, number];
    this.st.farm = this.f;
    const fd = this.fd;
    this.canHome();
    this.bucketHome();
    this.barrowHome();
    this.fillPens();
    for (let i = 0; i < 3; i++) {
      const [x, y] = this.dryWay(-1, -1, fd.meadow, 60);
      this.sheep.push({ x, y, tx: x, ty: y, wait: Math.random() * 4, flip: false, peck: 0 });
    }
    this.placeCows();
    this.load([
      ...Object.values(CROPS).flatMap((c) => [c.plant, c.item]),
      ...Object.keys(CROPS).map((c) => `zaad-${c}`), ...this.fd.scraps.map((sc) => sc.art), 'g-sprout', 'seeds', 'zaadkar', 'shovel', 'watering-can', 'regenton', 'composthoop', 'composthoop-leeg', 'composthoop-half', 'composthoop-klaar', 'trekker', 'trekker-body', 'trekker-wheel', 'trekker-steer', 'trekker-d', 'trekker-u', 'molen', 'molen-wieken', 'stal', 'stal-vol', 'kippenhok',
      'marktkraam', 'marktkraam-kisten', 'vrachtwagen', 'vrachtschip', 'havenkraan', ...BOX_ART, 'kist', 'ei', 'ei-los', 'melk', 'kaas', 'brood', 'meel', 'schillen', 'mest', 'compost', BUCKET, 'chemobox', 'onkruidgif', 'gif-fles', 'kruiwagen', ...BARROW_VIEWS, 'emmer-klaver', 'luizen', 'luis',
      'gifspuit', 'lieveheersbeestjes', 'pot-leeg', 'g-ladybug', 'bijenhotel', 'soja', 'sleutel', 'kip', 'schaap', 'koe', 'g-bird', 'tree', 'g-apple', 'peer', 'kersen', 'bee', 'munt', 'kaasmakerij', 'melkemmer',
      'varken', 'slachthuis', 'slachthuis-open', 'slagerij', ...MEAT.pig, ...MEAT.hen, ...MEAT.cow,
      'eendenhok', 'loopeend', 'loopeend-pik', 'g-duck', 'naaktslak', 'slak', 'eendenmest', 'mestemmer', 'mestemmer-leeg',
    ]);
    this.placeDucks();
  }

  // ---------- helpers ----------

  jobOf(task: FarmTask): number {
    return this.def.jobs.findIndex((job) => job.kind === 'farm' && job.task === task);
  }

  /** The job for this task is the one at hand, or done already. */
  reachedTask(task: FarmTask): boolean {
    const a = this.active();
    const k = this.jobOf(task);
    return k >= 0 && (a < 0 || a >= k);
  }

  /** The farm's one watering can: a real thing that lies where you put it down. At first it stands by the rain barrel. */
  private canSpot(): [number, number] {
    const [x, y] = this.fd.barrels[0];
    return [x + 58, y + 22];
  }

  private isCan(c: Carry | null | undefined): boolean {
    return c?.kind === 'thing' && c.art === 'watering-can' && !!c.tag?.startsWith('farm:');
  }

  /** Puts the can by the barrel when it is nowhere: not in your hands and not on the ground of this island. */
  private canHome() {
    if (this.isCan(this.s.carry) || this.droppedHere().some((d) => this.isCan(d.carry))) return;
    const [x, y] = this.canSpot();
    (this.s.dropped ??= []).push({ carry: { kind: 'thing', art: 'watering-can', tag: tagOf('can-0') }, x, y, isle: this.isleIndex });
  }

  /** Where the arrow goes when beds need water: the can first, then the barrel to fill it. */
  private canGoal(): { x: number; y: number; h: number } | null {
    const hold = this.holding();
    if (!hold?.startsWith('can-')) {
      const d = this.droppedHere().find((o) => this.isCan(o.carry));
      return d ? { x: d.x, y: d.y, h: 40 } : null;
    }
    const barrel = this.nearestOf(this.fd.barrels.map(([x, y]) => ({ x, y })));
    return barrel && { x: barrel.x, y: barrel.y, h: 80 };
  }

  task(): FarmTask | null {
    const job = this.def.jobs[this.active()];
    return job?.kind === 'farm' ? job.task : null;
  }

  /** De Waag, the weigh house: its game played to the end does the job 'weigh'. */
  private waag() {
    return this.def.props.find((p) => p.room?.game === 'waag') ?? null;
  }

  override houseDone(key: string) {
    super.houseDone(key);
    const spot = this.roomSpots().find((r) => r.key === key);
    if (spot?.room.game === 'waag') this.count('weigh', spot.x, spot.y - spot.h - 60);
  }

  /** Counts one more for the job of this task, if it is the one at hand. */
  private count(task: FarmTask, x: number, y: number): boolean {
    const j = this.active();
    const job = this.def.jobs[j];
    if (job?.kind !== 'farm' || job.task !== task) return false;
    this.st.jobs[j][0] += 1;
    this.reward(j, x, y);
    this.save();
    return true;
  }

  /** Ladybugs in the jar you carry (a jar carried over from an earlier visit counts as full). */
  private jarLeftNow(): number {
    return this.jarLeft > 0 ? this.jarLeft : LADYBUGS;
  }

  /** The ladybugs run about: away from you when you come close, back towards the hotel when they stray. */
  private chase(dt: number) {
    if (this.holding() !== 'jar') {
      // You put the jar back: they all go home.
      this.loose = [];
      return;
    }
    const p = this.p;
    const t = this.time;
    const [hx, hy] = this.fd.bugs;
    const solids = this.solids();
    // Only where you can stand too, so you can always get to them (not squeezed behind the scarecrow,
    // not in a pen, not in the water).
    const pens = [this.fd.meadow, this.fd.coop, this.fd.sty];
    const free = (x: number, y: number) => this.standable(x, y, 4, solids) && !pens.some((pen) => inPen(pen, x, y, -28));
    const inside = (x: number, y: number) => x > hx - ROAM.left && x < hx + ROAM.right && y > hy - ROAM.up && y < hy + ROAM.down;
    const rules: TagRules = { free, inside, home: [hx, hy + 20], scare: SCARE, catch: CATCH, walk: BUG_WALK, run: BUG_RUN, hopSpeed: BUG_HOP, hop: HOP };
    for (const b of this.loose) {
      if (b.caught || !scurry(b, dt, p, t, rules)) continue;
      b.caught = true;
      b.got = t;
      play('flutter');
      play('good', { at: 0.1 });
      this.burst(b.x, b.y - 10, 8, '#e8473b');
      this.flights.push({ t0: t, dur: 0.4, from: { x: b.x, y: b.y - 10 }, to: () => this.hands(), item: { kind: 'thing', art: 'g-ladybug', tag: '' }, scale: 0.4 });
    }
    if (this.loose.every((b) => b.caught)) {
      // All in: the jar is full.
      this.loose = [];
      this.jarLeft = LADYBUGS;
      this.s.carry = { kind: 'thing', art: 'lieveheersbeestjes', tag: tagOf('ladybugs') };
      this.hopAt = t;
      play('win');
      this.note(this.ft.hints.jarFull ?? '');
      this.save();
    }
  }

  /** What the compost in your hands is still good for (a shovel carried over from an earlier visit counts as full). */
  /** The farm's one compost bucket, full ('compost') or empty ('bucket'). The heap fills it; it never makes a new one. */
  private isBucket(c: Carry | null | undefined): boolean {
    return c?.kind === 'thing' && (c.art === 'compost' || c.art === BUCKET) && !!c.tag?.startsWith('farm:');
  }

  /** The bucket where it lies on this island (none while you hold it). */
  private bucketLying() {
    return this.droppedHere().find((d) => this.isBucket(d.carry)) ?? null;
  }

  /** At first the empty bucket stands by the heap. An older save may have more than one: keep one. */
  private bucketHome() {
    const all = this.droppedHere().filter((d) => this.isBucket(d.carry));
    const keep = this.isBucket(this.s.carry) ? 0 : 1;
    if (all.length > keep) this.s.dropped = (this.s.dropped ?? []).filter((d) => !all.slice(keep).includes(d));
    if (keep && !all.length) {
      const [x, y] = this.fd.heap;
      (this.s.dropped ??= []).push({ carry: { kind: 'thing', art: BUCKET, tag: tagOf('bucket') }, x: x + 80, y: y + 30, isle: this.isleIndex });
    }
  }

  protected override isTool(item: Carry): boolean {
    // The compost bucket, empty or full: the compost job's own arrow fetches it when it is needed.
    // A bag of seeds you put down is the same: no arrow to it unless a job wants seeds.
    return this.isBucket(item) || this.isPail(item) || this.idOf(item).startsWith('packet-') || (item.kind === 'thing' && item.tag === tagOf('barrow')) || super.isTool(item);
  }

  // ---------- the wheelbarrow ----------

  private isBarrow(c: Carry | Held | null | undefined): boolean {
    return c?.kind === 'thing' && c.tag === tagOf('barrow');
  }

  private barrowLying() {
    return this.droppedHere().find((d) => this.isBarrow(d.carry)) ?? null;
  }

  /** The wheelbarrow stands by the field at first; if it is nowhere (an older save), it is put back there. */
  private barrowHome() {
    const at = this.fd.barrow;
    if (!at || this.isBarrow(this.s.carry) || this.barrowLying()) return;
    (this.s.dropped ??= []).push({ carry: { kind: 'thing', art: 'kruiwagen', tag: tagOf('barrow') }, x: at[0], y: at[1], isle: this.isleIndex });
  }

  private barrowLoad(): Carry[] {
    return (this.f.barrow ??= []);
  }

  /** What a thing in the wheelbarrow is, as holding() would say it. */
  private idOf(c: Carry): string {
    return c.kind === 'thing' && c.tag.startsWith('farm:-1:') ? c.tag.slice('farm:-1:'.length) : '';
  }

  /** Anything you carry fits in the wheelbarrow (but not the wheelbarrow itself). */
  private barrowFits(c: Carry | null | undefined): boolean {
    return c?.kind === 'thing' && !this.isBarrow(c) && this.barrowLoad().length < BARROW;
  }

  private sellableId(id: string): boolean {
    return id === 'egg' || id === 'bread' || id === 'cheese' || id.startsWith('fruit-') || (id.startsWith('crop-') && id !== 'crop-schoof');
  }

  /** Where the wheelbarrow is now: in front of you while you push it, or where it stands. */
  private barrowAt(): { x: number; y: number } | null {
    if (this.isBarrow(this.s.carry)) {
      const side = this.p.facing === 'side' ? (this.p.flip ? -1 : 1) * 40 : 0;
      return { x: this.p.x + side, y: this.p.y + (this.p.facing === 'down' ? 18 : 4) };
    }
    const d = this.barrowLying();
    return d && { x: d.x, y: d.y };
  }

  /** Something flies into the wheelbarrow. */
  private intoBarrow(item: Carry, from: { x: number; y: number }) {
    this.barrowLoad().push(item);
    this.flights.push({ t0: this.time, dur: 0.45, from, to: () => { const b = this.barrowAt() ?? from; return { x: b.x, y: b.y - 40 }; }, item: item as Held, scale: 0.6 });
    play('thud', { vol: 0.5, at: 0.4 });
    this.save();
  }

  /** The wheelbarrow is tipped out: what is in it lands on the ground in front of it, side by side, to pick up again. */
  private tipOut() {
    const load = this.barrowLoad();
    const b = this.barrowAt();
    if (!load.length || !b) return;
    // In a row beside the wheelbarrow, going away from you (ahead of it when you face sideways), never on you.
    const facing = this.p.facing === 'side' ? (this.p.flip ? -1 : 1) : 0;
    const row = (dir: number, dy = 0) => {
      const x0 = dir === facing ? b.x + dir * 52 : this.p.x + dir * 70;
      return [0, 1, 2].map((k) => ({ x: x0 + dir * k * 36, y: b.y + 14 + dy + (k % 2) * 8 }));
    };
    const rows = (facing ? [facing, -facing] : [1, -1]).flatMap((dir) => [row(dir), row(dir, 50), row(dir, -40)]);
    // Not in a wall, and not behind a building or a tree, where you could not see it.
    const solids = this.solids();
    const covers = this.covers(solids);
    const before = (q: { x: number; y: number }) => solids.some((o) => o.y > q.y - 4 && o.y - q.y < 110 && Math.abs(o.x - q.x) < 60);
    const free = (q: { x: number; y: number }) => this.walkable(q.x, q.y) && !this.covered(q.x, q.y, covers) && !before(q);
    const spots = rows.find((r) => r.slice(0, load.length).every(free)) ?? rows[0];
    load.splice(0).forEach((item, k) => {
      const { x, y } = spots[k] ?? spots[0];
      const at = this.layDown(item, x, y);
      this.flights.push({ t0: this.time, dur: 0.42, from: { x: b.x, y: b.y - 40 }, to: () => ({ x: at.x, y: at.y - 10 }), item: item as Held, scale: 0.8 });
    });
    this.hopAt = this.time;
    play('thud', { vol: 0.6, at: 0.35 });
    this.save();
  }

  /** The things in the wheelbarrow, drawn on top of it (it stands at x, y; h is how tall it is drawn). */
  /** What is in the wheelbarrow, sunk into its tub: drawn before the barrow, so the rim hides the bottom of it. */
  private drawBarrowLoad(x: number, y: number, h: number, flip = false, ahead = false) {
    const tub = ahead ? x : x + h * 0.1 * (flip ? -1 : 1); // the tub sits towards the wheel (in the middle seen from behind or in front)
    const load = this.barrowLoad();
    load.forEach((c, k) => {
      if (c.kind !== 'thing') return;
      const side = k - (load.length - 1) / 2; // one thing in the middle, more side by side
      this.sprite(c.art, tub + side * h * 0.17, y - h * 0.3 - (side === 0 && load.length > 1 ? 3 : 0), h * 0.36, { shadow: false, rot: side * 0.25 });
    });
  }

  private scoopLeftNow(): number {
    return this.scoopLeft > 0 ? this.scoopLeft : SCOOP;
  }

  private seedLeftNow(): number {
    return this.seedLeft > 0 ? this.seedLeft : SEEDS;
  }

  private holding(): string | null {
    const c = this.carried();
    return c?.kind === 'farm' ? c.id : null;
  }

  /**
   * Over everything else: a ring filling up round what you will get, wherever the farm makes you wait
   * (the mill grinding, Anna baking, the slaughterhouse). See render/waitRing.ts.
   */
  protected override drawOver() {
    const t = this.time;
    const ring = (x: number, y: number, k: number, age: number, art: string) => drawWaitRing(this.ctx, x, y, k, age, t, this.imgs.get(art));
    if (t - this.grinding < MILL_SECS) {
      const [x, y] = this.flourSpot();
      ring(x, y - 95, (t - this.grinding) / MILL_SECS, t - this.grinding, 'meel');
    }
    const trip = this.annaTrip;
    if (trip?.stage === 'inside' || t - this.baking < BAKE_SECS) {
      const [x, y] = this.kitchenDoor();
      const k = trip ? 1 - trip.wait / BAKE_SECS : (t - this.baking) / BAKE_SECS;
      ring(x, y - 135, k, k * BAKE_SECS, 'brood');
    }
    const inn = this.inside;
    if (inn && this.fd.slaughter) {
      const age = t - inn.t0;
      if (age < INSIDE + 0.3) {
        const [x, y] = this.crateSpot();
        ring(x, y - 90, age / INSIDE, age, MEAT[inn.beast][0]);
      }
    }
  }

  /** Where the ground flour stands: beside the mill, outside its picture (so you tap the bag, not the mill). */
  private flourSpot(): [number, number] {
    return [this.fd.mill[0] + 125, this.fd.mill[1] + 30];
  }

  private take(what: string, art: string, x: number, y: number, n = 1) {
    const item: Carry = n > 1 ? { kind: 'thing', art, tag: tagOf(what), n } : { kind: 'thing', art, tag: tagOf(what) };
    // Pushing the wheelbarrow with room in it: what you pick up goes in there.
    if (this.barrowTakes(what)) return this.intoBarrow(item, { x, y });
    this.pickUp(item, x, y);
  }

  /** Pushing the wheelbarrow, can this pick-up go into it? Only things it can bring somewhere (stall, Anna, heap, chemobox). */
  private barrowTakes(what: string): boolean {
    return this.holding() === 'barrow' && this.barrowLoad().length < BARROW && BARROW_TAKES.test(what);
  }

  /** Lets go of what you carry: it flies to (x, y) and is gone. */
  private give(key: string, x: number, y: number, then: () => void) {
    this.putDown(key, x, y, then);
  }

  private cowsInside(): number {
    return this.fd.cows - this.goneOf('cow') + this.bornOf('cow') - this.f.cows - this.following.length;
  }

  private placeCows() {
    this.grazing = [];
    for (let i = 0; i < this.f.cows; i++) {
      const [x, y] = this.dryWay(-1, -1, this.fd.meadow, 70);
      this.grazing.push({ x, y, tx: x, ty: y, wait: Math.random() * 5, flip: false, peck: 0 });
    }
    this.markYoung('cow');
  }

  /**
   * Somewhere in a pen to walk to that is not in the pond, nor across it from (x, y) (x < 0: just a dry
   * spot). The pad keeps the whole animal on the bank, not only its feet.
   */
  private dryWay(x: number, y: number, pen: Pen, pad: number): [number, number] {
    const wet = (px: number, py: number) => this.inPond(px, py, 40);
    for (let k = 0; k < 24; k++) {
      const [tx, ty] = somewhere(pen, pad);
      if (wet(tx, ty)) continue;
      // Already standing at the water (a cow you just led in): any dry spot will do to get out.
      if (x < 0 || wet(x, y)) return [tx, ty];
      const n = Math.max(1, Math.ceil(dist(x, y, tx, ty) / 12));
      let dry = true;
      for (let i = 1; i < n && dry; i++) dry = !wet(x + ((tx - x) * i) / n, y + ((ty - y) * i) / n);
      if (dry) return [tx, ty];
    }
    return x < 0 ? somewhere(pen, pad) : [x, y];
  }

  private bedPlants(i: number): [number, number][] {
    const [x, y] = this.fd.beds[i];
    return [[x - BED.gap, y], [x, y], [x + BED.gap, y]];
  }

  private nearestOf<T extends { x: number; y: number }>(list: T[]): T | null {
    return this.nearest(list);
  }

  private bedsWhere(test: (b: Bed, i: number) => boolean): { x: number; y: number; i: number }[] {
    return this.f.beds.flatMap((b, i) => (test(b, i) ? [{ x: this.fd.beds[i][0], y: this.fd.beds[i][1], i }] : []));
  }

  private ripe(b: Bed) {
    return b.crop !== null && b.grow >= 1;
  }

  private raining(): boolean {
    return this.wx === 'drizzle' || this.wx === 'rain' || this.wx === 'storm';
  }

  /** Where the seed bag of crop number `k` stands on the cart: the middle of its bottom. */
  /**
   * The pictures in each crate of the stall (by crate number). A kind of food to a crate, the front row first;
   * with more kinds than crates, two kinds share one.
   */
  private stallCrates(): string[][] {
    const kinds = this.stallKinds();
    const crates: string[][] = STALL_CRATES.map(() => []);
    const per = kinds.length > CRATE_ORDER.length ? 2 : 3;
    kinds.forEach(([art, n], k) => crates[CRATE_ORDER[k % CRATE_ORDER.length]].push(...Array(Math.min(per, n)).fill(art)));
    return crates;
  }

  /** The crate for this kind of food is full: no more of it fits in the stall until some is sold. */
  private crateFull(art: string): boolean {
    return (this.f.stock[art === 'ei-los' ? 'ei' : art] ?? 0) >= CRATE_MAX;
  }

  /** Say that there is no more room in the stall for this kind of food, by name. */
  private stallFull(art: string) {
    const name = this.ft.market.names[art === 'ei-los' ? 'ei' : art]?.[1];
    this.poked.set('stall', { t0: this.time, how: 'shake' });
    play('thud', { vol: 0.4 });
    this.hint(name ? fmt(this.ft.hints.stallFull ?? '', { thing: name }) : this.ft.hints.stallFullAny ?? '');
  }

  /** The kinds of food in the stall, in the order they get their crates: only what you brought. */
  private stallKinds(): [string, number][] {
    return Object.entries(this.f.stock).filter(([, n]) => n > 0);
  }

  /** Where a crate of the stall is in the world: the middle of its floor. */
  private crateAt(k: number): [number, number] {
    const [x, y] = this.fd.stall;
    const [px, py] = STALL_CRATES[k % STALL_CRATES.length];
    return [x + ((px - 260) / 520) * STALL_H, y - ((520 - py) / 520) * STALL_H];
  }

  /** How far each bag of seeds is lifted off its shelf: the one you point at comes up a little. */
  private bagLift = new Map<string, number>();
  private bagTime = 0;

  /** The bag of seeds the mouse is on (or, without a mouse, the one whose button is up), if any. */
  private pointedBag(): string | null {
    const a = this.hover ?? this.near;
    return a?.isle?.op === 'packet' ? a.isle.id ?? null : null;
  }

  /** The bag you point at glows on the cart itself (drawThings), not on the ground behind it. */
  protected override pointPic(a: Inter): { art: string; x: number; y: number; h: number } | null {
    if (a.isle?.op === 'packet' && a.isle.id) {
      const [x, y] = this.packetAt(this.fd.crops.indexOf(a.isle.id));
      return { art: `zaad-${a.isle.id}`, x, y: y - (this.bagLift.get(a.isle.id) ?? 0), h: BAG_H };
    }
    // The flour is the bag beside the mill, not the mill.
    if (a.isle?.op === 'flour') {
      const [x, y] = this.flourSpot();
      return { art: 'meel', x, y, h: 46 };
    }
    // The butcher's is a building: it lights up with an outline, like a house, not a ring on the ground.
    if ((a.isle?.op === 'slagerij' || a.isle?.op === 'meatgame') && this.fd.butcher) {
      const [x, y] = this.fd.butcher;
      return { art: 'slagerij', x, y, h: BUTCHER_H };
    }
    return super.pointPic(a);
  }

  private packetAt(k: number): [number, number] {
    const [x, y] = this.fd.seeds;
    const [px, py] = SHELF[k % SHELF.length];
    return [x + ((px - 260) / 520) * CART_H, y - ((520 - py) / 520) * CART_H];
  }

  /** Whether this compost scrap is on the heap already. */
  private scrapUsed(k: number): boolean {
    return ((this.f.scraps ?? 0) & (1 << k)) !== 0;
  }

  /** What the button says for a compost scrap: by its picture. */
  private scrapLabel(art: string): string {
    const L = this.ft.labels;
    return (art === 'schillen' ? L.peels : art === 'mest' ? L.manure : art === 'leaves' ? L.leaves : L.eggshells) ?? '';
  }

  /**
   * On the ground just in front of the farmhouse, right of its green front door (measured on `boerderij` at
   * 200 tall). It must stand in front of the house (further down than its middle), or the house hides it.
   */
  /** Where Anna stands, by her kitchen: she bakes the bread. */
  private anna(): [number, number] {
    const n = this.def.npcs.find((p) => p.id === 'anna');
    if (this.annaTrip?.stage === 'inside') return this.annaTrip.door;
    return n ? [n.x, n.y] : this.kitchenDoor();
  }

  /** The kitchen job (a game inside the farmhouse) while it is the one at hand and not done yet. */
  private kitchenJob(): { label: string } | null {
    const job = this.def.jobs[this.active()];
    if (job?.kind !== 'craft' || !job.doors.some((d) => d.art === 'boerderij')) return null;
    if (job.doors.length === 1 && puzzlesDone(job, this.st.jobs[this.active()])) return null;
    return { label: this.jt(job).labels?.[0] ?? '' };
  }

  private kitchenDoor(): [number, number] {
    const [x, y] = this.fd.kitchen;
    return [x + 78, y + 22];
  }

  /** Beside the big open door in the middle of the stable. */
  private stableDoor(): [number, number] {
    const [x, y] = this.fd.stable;
    return [x + 46 * ST, y + 6];
  }

  // ---------- the farm keeps going ----------

  protected override ambient(dt: number) {
    super.ambient(dt);
    // The ladybugs at work: a crunch for every aphid, and the bed counts once they fly off.
    for (const h of [...this.hunts]) {
      const q = this.time - h.t0;
      const [bx, by] = this.fd.beds[h.bed];
      while (h.eaten < LICE && q >= HUNT_IN + 0.5 + h.eaten * HUNT_GAP) {
        const at = this.lousePos(h.bed, h.eaten, h.t0 + HUNT_IN + 0.5 + h.eaten * HUNT_GAP);
        h.eaten += 1;
        play('tok', { vol: 0.35, rate: 1.3 + Math.random() * 0.3 });
        this.burst(at.x, at.y - 4, 4, '#8bc34a');
      }
      if (q >= HUNT_END) {
        this.hunts.splice(this.hunts.indexOf(h), 1);
        this.burst(bx, by - 30, 10, '#e8473b');
        if (!this.count('pests', bx, by - 50)) play('good');
      }
    }
    // A bed saved while its ladybugs were still at work and you left: it counts all the same.
    if (this.task() === 'pests' && this.f.pests && !this.hunts.length && !this.f.beds.some((b) => b.bugs)) {
      const j = this.active();
      // The beds count first, then each poison in the chemobox.
      const want = PEST_BEDS + this.chemCount();
      if (this.st.jobs[j][0] < want) {
        this.st.jobs[j][0] = want - 1;
        this.count('pests', this.fd.bugs[0], this.fd.bugs[1] - 60);
      }
    }
    // The compost job counts the beds with compost in them: a bed spread while the count was not running
    // (an older save, a job that moved) still counts, so the job can always finish.
    if (this.task() === 'compost') {
      const j = this.active();
      const fed = this.f.beds.filter((b) => b.soil === 2).length;
      if (this.st.jobs[j][0] < fed) {
        this.st.jobs[j][0] = fed - 1;
        const [hx, hy] = this.fd.heap;
        this.count('compost', hx, hy - 60);
      }
    }
    if (this.driving) this.tractorRoll += this.rideDist - this.lastRide;
    this.lastRide = this.rideDist;
    const f = this.f;
    const fd = this.fd;
    const t = this.time;
    // The tractor stays on land: at the pier you climb off.
    // Only at the pier itself: elsewhere along the beach you may drive (and park) as low as you like.
    const pier = this.g.pier;
    if (this.driving && this.p.y > pier.y - 40 && Math.abs(this.p.x - (pier.x + pier.w / 2)) < pier.w) {
      // Leave the tractor just above the pier, so getting on again does not throw you straight off.
      this.p.y = pier.y - 41;
      this.park();
    }
    if (this.driving) {
      f.tractor = [this.p.x, this.p.y];
      // Over a hard bed: the plough turns it.
      const v = Math.hypot(this.vel.x, this.vel.y);
      if (v > 30) {
        f.beds.forEach((b, i) => {
          const [bx, by] = fd.beds[i];
          if (b.soil === 0 && Math.abs(this.p.x - bx) < BED.w / 2 + 6 && Math.abs(this.p.y - by) < BED.h / 2 + 22) {
            b.soil = 1;
            play('dig');
            this.burst(bx, by - 6, 12, '#8a5a34');
            if (!this.count('plough', bx, by - 30)) this.save();
          }
        });
      }
    }

    // An empty bed does not stay soft for ever: once the harvest has begun, a bed that lies bare too long
    // goes hard again (and loses its compost), and the tractor has to plough it once more. Not all at once:
    // each bed waits a little longer than the one before.
    // While somebody talks or a game is open the field waits: nothing dries, hardens or gets eaten behind your back.
    const still = this.dialog !== null || this.paused;
    if (this.reachedTask('harvest') && !still) {
      f.beds.forEach((b, i) => {
        if (b.crop || b.soil === 0) return void (b.bare = 0);
        b.bare = (b.bare ?? 0) + dt;
        // The youngest get more time before an empty bed hardens again.
        if (b.bare < (HARDEN + i * 11) * patience()) return;
        Object.assign(b, { soil: 0, water: 0, bare: 0 });
        const [bx, by] = fd.beds[i];
        this.burst(bx, by - 6, 8, '#c2a77a');
        this.save();
      });
    }

    // The beds.
    const wet = this.raining();
    const hot = this.wx === 'heat' ? 2 : 1;
    // Seeds landing in their spots: a little puff of earth each.
    const sw = this.sowing;
    if (sw) {
      while (sw.landed < 3 && t >= sw.t0 + SOW_FIRST + sw.landed * SOW_GAP) {
        const [px, py] = this.bedPlants(sw.bed)[sw.landed];
        for (let n = 0; n < 5; n++) this.crumbs.push({ x: px - 6 + n * 3, y: py, vx: (n - 2) * 14, vy: -40 - Math.random() * 30, t0: t });
        play('tok', { vol: 0.5, rate: 0.9 + sw.landed * 0.1 });
        sw.landed += 1;
      }
    }
    const w = this.pour;
    if (w) f.beds[w.bed].water = Math.max(f.beds[w.bed].water, w.from + (1 - w.from) * Math.min(1, Math.max(0, (t - w.t0 - 0.5) / (POUR - 0.5))));
    f.beds.forEach((b, i) => {
      if (wet && b.soil > 0) b.water = 1;
      // Rain on freshly sown seeds counts as watering them.
      if (wet && b.crop && !b.counted) {
        b.counted = true;
        if (!this.count('sow', fd.beds[i][0], fd.beds[i][1] - 40)) this.save();
      }
      if (!still) b.water = Math.max(0, b.water - (dt / DRY_SECS) * hot);
      if (!b.crop || b.grow >= 1 || still) return;
      const bird = this.birds.some((k) => k.bed === i && k.flee < 0);
      if (b.water <= 0.02 || bird) return;
      const crop = CROPS[b.crop];
      b.grow = Math.min(1, b.grow + (dt / crop.secs) * (b.soil === 2 ? COMPOST : 1) * (b.bugs ? 0.25 : 1));
      if (b.grow >= 1) this.burst(fd.beds[i][0], fd.beds[i][1] - 40, 6, '#ffd23f');
    });
    // Aphids come when it is time for them.
    if (this.task() === 'pests' && !f.pests) {
      f.pests = true;
      let sick = this.bedsWhere((b) => b.crop !== null).map((p) => p.i);
      if (sick.length < 4) {
        // Not enough grows: a bit of lettuce comes up by itself, so there is something to save.
        this.bedsWhere((b) => b.crop === null).slice(0, 4 - sick.length).forEach((p) => Object.assign(f.beds[p.i], { soil: Math.max(1, f.beds[p.i].soil), crop: 'sla', grow: 0.4, water: 1, counted: true }));
        sick = this.bedsWhere((b) => b.crop !== null).map((p) => p.i);
      }
      sick.slice(0, PEST_BEDS).forEach((i) => (f.beds[i].bugs = true));
      this.save();
    }

    if (this.loose.length) this.chase(dt);
    this.duckStep(dt);
    this.duckPoo(dt);

    // The orchard: fruit ripens on the trees, a new one every FRUIT_SECS, up to three a tree.
    const fruit = (f.fruit ??= fd.orchard.map(() => FRUIT_SPOTS.length));
    fd.orchard.forEach((_, i) => {
      if ((fruit[i] ?? 0) >= FRUIT_SPOTS.length) return;
      // With the ducks in the orchard the trees keep their leaves and get manure: the fruit comes faster.
      this.ripening[i] = (this.ripening[i] ?? FRUIT_SECS) - dt * (f.ducks?.out ? 1.6 : 1);
      if (this.ripening[i] > 0) return;
      this.ripening[i] = FRUIT_SECS;
      fruit[i] = (fruit[i] ?? 0) + 1;
    });

    // Birds come for freshly sown seeds; tap them and they fly off. They leave by themselves too.
    // One at a time, and never while you are reading or in a game: then the birds wait too.
    if (still) for (const k of this.birds) if (k.flee < 0) ((k.peck += dt), (k.leave += dt));
    if (!still) this.nextBird -= dt;
    if (this.nextBird <= 0) {
      this.nextBird = 26 + Math.random() * 18;
      const seedy = this.bedsWhere((b) => b.crop !== null && b.grow < 0.35 && !b.bugs && !b.eaten).filter((p) => !this.birds.some((k) => k.bed === p.i));
      if (seedy.length && !this.birds.length) {
        const bed = seedy[Math.floor(Math.random() * seedy.length)].i;
        this.birds.push({ bed, t0: t, leave: t + 40, flee: -1, peck: t + 0.8 + PECK });
        this.sfx('flap', fd.beds[bed][0], fd.beds[bed][1], 900);
        this.call('g-bird', fd.beds[bed][0], fd.beds[bed][1], 900, { at: 0.5 });
        // Tell it once in a while, so a child knows something is going on at the field.
        if (t - this.birdTold > 20) {
          this.birdTold = t;
          this.note(this.ft.hints.birdCame ?? '');
        }
      }
    }
    for (const k of this.birds) {
      if (k.flee >= 0 || t < k.peck) continue;
      const b = f.beds[k.bed];
      const spot = [0, 1, 2].find((n) => !((b.eaten ?? 0) & (1 << n)));
      if (!b.crop || b.grow >= 0.35 || spot === undefined) {
        k.flee = t;
        continue;
      }
      // Peck: the seeds of one spot are gone.
      b.eaten = (b.eaten ?? 0) | (1 << spot);
      k.peck = t + PECK;
      const [px, py] = this.bedPlants(k.bed)[spot];
      this.burst(px, py - 4, 6, '#f3e3b0');
      this.sfx('tok', px, py, 600, { vol: 0.5 });
      this.sfx('tok', px, py, 600, { vol: 0.5, at: 0.14 });
      if ([1, 2, 4].filter((bit) => b.eaten! & bit).length >= 2) {
        // Its belly is full: it flies off. One plant is always left, so nothing you did is ever undone.
        k.flee = t;
        this.sfx('flap', px, py, 700, { at: 0.4 });
        this.note(this.ft.hints.birdFull ?? '');
      } else if (dist(this.p.x, this.p.y, px, py) < 900) {
        this.note(this.ft.hints.birdAte ?? '');
      }
      this.save();
    }
    this.birds = this.birds.filter((k) => {
      if (k.flee < 0 && t > k.leave) k.flee = t;
      return k.flee < 0 || t - k.flee < 1.2;
    });

    // The mill turns in the wind, and fast while it grinds.
    const grinding = t - this.grinding < MILL_SECS;
    this.sails += dt * (grinding ? 3.2 : this.wx === 'wind' || this.wx === 'storm' ? 1.4 : 0.55);
    if (this.grinding > 0 && !grinding && t - this.grinding < MILL_SECS + dt * 2) {
      f.flour += 1;
      this.grinding = -9;
      play('good');
      this.burst(fd.mill[0] + 40, fd.mill[1] - 20, 10, '#ffffff');
      this.save();
    }
    if (this.annaTrip && !stepTrip(this.annaTrip, dt)) this.annaTrip = null;
    if (this.baking > 0 && t - this.baking > BAKE_SECS) {
      f.bread += 1;
      this.baking = -9;
      play('good');
      const [ax, ay] = this.anna();
      this.burst(ax - 16, ay - 40, 10, '#ffd23f');
      this.save();
    }

    // Hens potter about and peck; now and then one lays an egg.
    const potter = (w: Walker, pen: Pen, pad: number, sp: number) => {
      const d = dist(w.x, w.y, w.tx, w.ty);
      if (d < 4) {
        w.wait -= dt;
        w.peck = Math.max(0, w.peck - dt);
        if (w.wait <= 0) {
          [w.tx, w.ty] = this.dryWay(w.x, w.y, pen, pad);
          w.wait = 1.5 + Math.random() * 4;
          if (Math.random() < 0.5) w.peck = 1.2;
        }
        return;
      }
      const step = Math.min(d, sp * dt);
      w.flip = w.tx < w.x;
      w.x += ((w.tx - w.x) / d) * step;
      w.y += ((w.ty - w.y) / d) * step;
    };
    this.hens.forEach((h) => potter(h, fd.coop, 26, 50));
    this.sheep.forEach((s) => potter(s, fd.meadow, 60, 32));
    this.grazing.forEach((c) => potter(c, fd.meadow, 70, 22));
    this.nextEgg -= dt;
    if (this.nextEgg <= 0) {
      this.nextEgg = 22 + Math.random() * 18;
      if (f.eggs.length < 3 && this.reached(10)) {
        const h = this.hens[Math.floor(Math.random() * this.hens.length)];
        f.eggs.push([Math.round(h.x), Math.round(h.y + 4)]);
        this.sfx('pop', h.x, h.y, 500, { vol: 0.7 });
        this.sfx('cackle', h.x, h.y, 600, { at: 0.2 });
      }
    }

    // Cows that follow you: over the trail you walked, a little apart. Inside the meadow they stay.
    const last = this.following[this.following.length - 1];
    this.following.forEach((c, k) => {
      const lead = k === 0 ? { x: this.p.x, y: this.p.y } : this.following[k - 1];
      const tail = c.trail[c.trail.length - 1] ?? [c.x, c.y];
      if (dist(lead.x, lead.y, tail[0], tail[1]) > 12) c.trail.push([lead.x, lead.y]);
      let budget = 200 * dt;
      while (budget > 0 && c.trail.length && dist(c.x, c.y, lead.x, lead.y) > 62) {
        const [tx, ty] = c.trail[0];
        const d = dist(c.x, c.y, tx, ty);
        c.flip = tx < c.x;
        if (d <= budget) {
          c.x = tx;
          c.y = ty;
          budget -= d;
          c.trail.shift();
        } else {
          c.x += ((tx - c.x) / d) * budget;
          c.y += ((ty - c.y) / d) * budget;
          budget = 0;
        }
      }
      if (inPen(fd.meadow, c.x, c.y, 40)) {
        this.following = this.following.filter((o) => o !== c);
        f.cows += 1;
        c.tx = c.x;
        c.ty = c.y;
        c.wait = 2;
        this.grazing.push(c);
        play('good');
        this.call('koe', c.x, c.y, 600, { at: 0.25 });
        this.note(this.ft.hints.cowIn ?? '');
        if (!this.count('herd', c.x, c.y - 60)) this.save();
      }
    });
    void last;

    // Methane: cows burp. Many cows inside a stable on soy: lots of it. A few on the grass: a little.
    this.nextPuff -= dt;
    const inside = this.cowsInside();
    if (this.nextPuff <= 0) {
      this.nextPuff = inside > 0 ? 1.4 / Math.max(1, inside) : 6 + Math.random() * 6;
      const [sx, sy] = fd.stable;
      if (inside > 0) this.methane.push({ x: sx - 60 * ST + Math.random() * 120 * ST, y: sy - 130 * ST, age: 0, vx: 8 + Math.random() * 10, big: 1 });
      else if (this.grazing.length) {
        const c = this.grazing[Math.floor(Math.random() * this.grazing.length)];
        this.methane.push({ x: c.x + (c.flip ? -30 : 30), y: c.y - 50, age: 0, vx: 6, big: 0.6 });
        // Not every little cloud is heard.
        if (Math.random() < 0.4) this.sfx('burp', c.x, c.y, 500, { vol: 0.5 });
      }
      if (inside > 0 && t - this.burpAt > 9 && dist(this.p.x, this.p.y, sx, sy) < 420) {
        this.burpAt = t;
        this.sfx('burp', sx, sy, 900);
        const lines = this.ft.lines.burp ?? ['Boerrrp!'];
        this.burpSay = lines[Math.floor(Math.random() * lines.length)];
      }
    }
    this.methane.forEach((m) => {
      m.age += dt;
      m.x += m.vx * dt;
      m.y -= 18 * dt;
    });
    this.methane = this.methane.filter((m) => m.age < 3.5);
    if (!still) this.barnyard(dt);
    this.harbourOn(dt);

    this.butcherOn(dt);
    this.marketOn(dt);
    this.fieldGlow = (this.fieldGlow + dt) % 10;
  }

  /** Now and then one of the farm's animals near you calls: a hen, a sheep, a cow, a pig, a bee in the orchard. */
  private barnyard(dt: number) {
    this.nextCall -= dt;
    if (this.nextCall > 0) return;
    this.nextCall = 6 + Math.random() * 6;
    // While the slaughterhouse is at work the farm keeps quiet.
    if (this.inside) return;
    const fd = this.fd;
    const all: [string, number, number][] = [
      ...this.hens.map((w): [string, number, number] => ['kip', w.x, w.y]),
      ...this.sheep.map((w): [string, number, number] => ['schaap', w.x, w.y]),
      ...[...this.grazing, ...this.following].map((w): [string, number, number] => ['koe', w.x, w.y]),
      ...this.pigs.map((w): [string, number, number] => ['varken', w.x, w.y]),
    ];
    if (this.cowsInside() > 0) all.push(['koe', fd.stable[0], fd.stable[1]]);
    if (this.led) all.push([BEAST_ART[this.led.beast], this.led.w.x, this.led.w.y]);
    this.ducks.forEach((k) => all.push(['g-duck', k.x, k.y]));
    if (this.reached(40)) fd.orchard.forEach(([x, y]) => all.push(['bee', x, y - 60]));
    const near = all.filter(([, x, y]) => dist(this.p.x, this.p.y, x, y) < 400);
    if (!near.length) return;
    const [art, x, y] = near[Math.floor(Math.random() * near.length)];
    this.call(art, x, y, 600, { vol: 0.6 });
  }

  // ---------- the harbour ----------
  //
  // Food from far away comes in by ship. The crane lifts the containers onto the quay, one by one, and the
  // lorries take them to the shop and come back for the next. The more of that food you grow and sell
  // yourself, the fewer lorries are needed: they stay parked. Bananas and cocoa never grow here, so one
  // lorry keeps going, even when the island feeds itself.

  /** How long the road from the quay to the shop is, and a point on it (0 at the quay). */
  private roadLen(): number {
    const r = this.fd.harbour.road;
    let n = 0;
    for (let i = 1; i < r.length; i++) n += dist(r[i - 1][0], r[i - 1][1], r[i][0], r[i][1]);
    return n;
  }
  private roadAt(s: number): [number, number] {
    const r = this.fd.harbour.road;
    for (let i = 1; i < r.length; i++) {
      const d = dist(r[i - 1][0], r[i - 1][1], r[i][0], r[i][1]);
      if (s <= d || i === r.length - 1) {
        const u = Math.max(0, Math.min(1, s / d));
        return [r[i - 1][0] + (r[i][0] - r[i - 1][0]) * u, r[i - 1][1] + (r[i][1] - r[i - 1][1]) * u];
      }
      s -= d;
    }
    return r[0];
  }

  /** How many lorries are still needed: three, one less for every two foods you grew and sold, and one at the end. */
  private lorriesNeeded(): number {
    if (this.marketFinished()) return 1;
    const own = (this.f.sold ?? []).filter((a) => GROWS_HERE.includes(a)).length;
    return Math.max(1, LORRIES - Math.floor(own / 2));
  }

  /** Where the lorries that are not needed any more stand, on the quay. */
  private parking(k: number): [number, number] {
    const [x, y] = this.fd.harbour.stack;
    return k === 1 ? [x - 150, y + 70] : [x + 40, y + 72];
  }

  /** A lorry: where it is, and whether it drives to the left (on the way to the shop). */
  private lorryAt(l: Lorry): { x: number; y: number; left: boolean } {
    if (l.parked) {
      const [x, y] = this.parking(l.parked);
      return { x, y, left: true };
    }
    const L = this.roadLen();
    if (l.s <= L) {
      const [x, y] = this.roadAt(l.s);
      return { x, y, left: true };
    }
    const [x, y] = this.roadAt(2 * L - l.s);
    return { x, y: y + LORRY_LANE, left: false };
  }

  /** Where the ship lies now, and whether it looks to the left. */
  private shipAt(): { x: number; y: number; left: boolean } {
    const [bx, by] = this.fd.harbour.ship;
    const sh = this.ship;
    const u = smooth((this.time - sh.t0) / SHIP_SAIL);
    if (sh.state === 'in') return { x: SHIP_FAR - (SHIP_FAR - bx) * u, y: by, left: true };
    if (sh.state === 'out') return { x: bx + (SHIP_FAR - bx) * u, y: by, left: false };
    if (sh.state === 'away') return { x: SHIP_FAR, y: by, left: false };
    return { x: bx, y: by, left: true };
  }

  /** Where the crane's trolley is, how far its hook hangs down, and whether a container hangs from it. */
  private craneAt(): { x: number; hook: number; box: string | null } {
    const h = this.fd.harbour;
    const top = h.crane[1] - LIFTED - BOX;
    const rest = { x: h.stack[0], hook: top, box: null };
    const lift = this.lift;
    if (!lift) return rest;
    const u = this.time - lift.t0;
    const pick = this.fd.harbour.ship[0] - 10;
    const drop = h.stack[0];
    const deck = h.ship[1] - SHIP_DECK - BOX;
    const onStack = h.stack[1] - (this.stack.length + 1) * BOX;
    const L = LIFT;
    const part = (a: number, b: number) => smooth((u - a) / (b - a));
    if (u < L.out) return { x: drop + (pick - drop) * part(0, L.out), hook: top, box: null };
    if (u < L.down) return { x: pick, hook: top + (deck - top) * part(L.out, L.down), box: null };
    if (u < L.grab) return { x: pick, hook: deck, box: lift.art };
    if (u < L.up) return { x: pick, hook: deck + (top - deck) * part(L.grab, L.up), box: lift.art };
    if (u < L.back) return { x: pick + (drop - pick) * part(L.up, L.back), hook: top, box: lift.art };
    if (u < L.drop) return { x: drop, hook: top + (onStack - top) * part(L.back, L.drop), box: lift.art };
    return { x: drop, hook: onStack + (top - onStack) * part(L.drop, L.end), box: null };
  }

  private harbourOn(dt: number) {
    const t = this.time;
    const sh = this.ship;
    const h = this.fd.harbour;
    // The ship: in, unload, out, a while away, in again (less often once the island feeds itself).
    // It sounds its horn when it is in, and once more when it leaves.
    if (sh.state === 'moored') {
      if (!this.lift && sh.load > 0 && this.stack.length < STACK_MAX) {
        this.lift = { t0: t, art: BOX_ART[Math.floor(Math.random() * BOX_ART.length)] };
        // The trolley runs out to the ship.
        this.sfx('whir', h.crane[0], h.crane[1], 800, { dur: LIFT.out });
      }
      if (!this.lift && sh.load === 0) {
        this.ship = { state: 'out', t0: t, load: 0 };
        this.sfx('horn', h.ship[0], h.ship[1], 1400, { vol: 0.8 });
      }
    } else if (sh.state === 'out' && t - sh.t0 > SHIP_SAIL) this.ship = { state: 'away', t0: t, load: 0 };
    else if (sh.state === 'away' && t - sh.t0 > (this.marketFinished() ? 40 : 16)) this.ship = { state: 'in', t0: t, load: 0 };
    else if (sh.state === 'in' && t - sh.t0 > SHIP_SAIL) {
      this.ship = { state: 'moored', t0: t, load: this.marketFinished() ? 2 : SHIP_LOAD };
      this.sfx('horn', h.ship[0], h.ship[1], 1400, { vol: 0.8 });
    }
    // And back again with the container.
    if (this.lift && !this.lift.back && t - this.lift.t0 >= LIFT.up) {
      this.lift.back = true;
      this.sfx('whir', h.crane[0], h.crane[1], 800, { dur: LIFT.back - LIFT.up, rate: 0.9 });
    }
    // The crane puts its container down on the stack.
    if (this.lift && t - this.lift.t0 >= LIFT.drop && !this.lift.art.endsWith('!')) {
      this.stack.push(this.lift.art);
      this.lift.art += '!';
      this.ship.load = Math.max(0, this.ship.load - 1);
      this.sfx('thump', h.stack[0], h.stack[1], 800);
    }
    if (this.lift && t - this.lift.t0 >= LIFT.end) this.lift = null;

    // The lorries.
    if (!this.lorries.length) {
      const L = this.roadLen();
      this.lorries = [0, L * 0.6, 2 * L - LORRY_GAP - 10].map((s) => ({ s, wait: 0, loaded: s > 0 && s < L, parked: 0, puff: 0, honk: -9 }));
    }
    const L = this.roadLen();
    const need = this.lorriesNeeded();
    for (const l of this.lorries) {
      if (l.parked) continue;
      if (l.wait > 0) {
        l.wait -= dt;
        continue;
      }
      // At the quay: not needed any more? Park. Else wait for a container.
      if (l.s === 0 && !l.loaded) {
        const driving = this.lorries.filter((o) => !o.parked).length;
        if (driving > need) {
          l.parked = [1, 2].find((k) => !this.lorries.some((o) => o.parked === k)) ?? 1;
          continue;
        }
        if (!this.stack.length) continue;
        this.stack.shift();
        l.loaded = true;
        l.wait = 1.4;
        continue;
      }
      // Keep a distance to the lorry ahead, and stop for anyone on the road.
      const ahead = Math.min(...this.lorries.filter((o) => o !== l && !o.parked).map((o) => (o.s - l.s + 2 * L) % (2 * L)).filter((d) => d > 0), 9999);
      if (ahead < LORRY_GAP) continue;
      const me = this.lorryAt(l);
      const front = me.x + (me.left ? -80 : 80);
      if (dist(this.p.x, this.p.y, front, me.y) < 75 || dist(this.p.x, this.p.y, me.x, me.y) < 60) {
        if (t - l.honk > 4) {
          l.honk = t;
          this.sfx('honk', me.x, me.y, 800, { rate: 0.7 });
        }
        continue;
      }
      let next = l.s + LORRY_V * dt;
      if (l.s < L && next >= L) {
        next = L;
        l.wait = 2.5;
        l.loaded = false;
      }
      if (next >= 2 * L) next = 0;
      l.s = next;
      // Puffs from the exhaust, at the back.
      l.puff -= dt;
      if (l.puff <= 0) {
        l.puff = l.loaded ? 0.35 : 0.6;
        const at = this.lorryAt(l);
        this.exhaust.push({ x: at.x + (at.left ? 52 : -52), y: at.y - 15, age: 0, vx: at.left ? 14 : -14, big: l.loaded ? 0.8 : 0.55 });
      }
    }
    this.exhaust.forEach((m) => {
      m.age += dt;
      m.x += m.vx * dt;
      m.y -= 14 * dt;
    });
    this.exhaust = this.exhaust.filter((m) => m.age < 2.5);
  }

  /** You can walk on the quay; the crane's legs, the containers and the lorries are in the way. */
  override walkable(x: number, y: number): boolean {
    const q = this.fd.harbour.quay;
    return super.walkable(x, y) || (x > q.x + 6 && x < q.x + q.w - 6 && y > q.y && y < q.y + q.h - 8);
  }

  private harbourSolids(list: Circle[]) {
    const h = this.fd.harbour;
    const [cx, cy] = h.crane;
    // The containers stand between the crane's legs: one wide thing to walk around.
    list.push({ x: cx - 50, y: cy - 6, r: 22 }, { x: cx, y: cy - 8, r: 34 }, { x: cx + 50, y: cy - 6, r: 22 });
    // A lorry is in the way, but never one that drove up against you: you could not step away from it.
    for (const l of this.lorries) {
      const at = this.lorryAt(l);
      for (const c of [{ x: at.x - 34, y: at.y - 8, r: 28 }, { x: at.x + 34, y: at.y - 8, r: 28 }]) {
        if (dist(this.p.x, this.p.y, c.x, c.y) > c.r + 40) list.push(c);
      }
    }
  }

  private harbourPokes(poke: (p: Poke, range?: number) => void, look: (key: string, x: number, y: number, tall: number, art: string, range?: number) => void) {
    const h = this.fd.harbour;
    // The containers open the lorry screen: what is in them, and where it comes from (Truck.tsx).
    poke({ key: 'haven', x: h.stack[0], y: h.stack[1], tall: Math.max(1, this.stack.length) * BOX + 20, art: this.stack[0] ?? 'container-rood', verb: 'peek', how: 'bounce', colour: '#ffffff', open: 'truck' }, 100);
    if (this.ship.state === 'moored') look('ship', h.quay.x + h.quay.w - 20, h.ship[1] - 40, 160, 'vrachtschip', 120);
  }

  private drawHarbour(add: (x: number, y: number, draw: () => void) => void) {
    const ctx = this.ctx;
    const h = this.fd.harbour;
    const t = this.time;
    // The ship, rocking a little.
    const ship = this.shipAt();
    if (this.ship.state !== 'away') {
      add(ship.x, ship.y, () => {
        ctx.fillStyle = 'rgba(20,50,90,.2)';
        ellipse(ctx, ship.x, ship.y + 4, 135, 13);
        ctx.fill();
        this.sprite('vrachtschip', ship.x, ship.y, SHIP_H, { flip: ship.left, shadow: false, rot: Math.sin(t * 1.2) * 0.012, lift: Math.sin(t * 1.6) * 2, ...(this.ship.state === 'moored' ? this.wob('ship') : {}) });
      });
    }
    // The crane on its legs, with the trolley, the cable and whatever hangs from it (in front of the ship).
    const [lx, ly] = h.crane;
    add(lx, ly, () => this.sprite('havenkraan', lx + (280 - CRANE_LEGS) * CK, ly, CRANE_H, { shadow: false, ...this.wob('crane') }));
    const cr = this.craneAt();
    add(cr.x, h.ship[1] + 2, () => {
      const ty = ly - TROLLEY;
      ctx.save();
      ctx.fillStyle = '#3d4a5c';
      ctx.fillRect(cr.x - 14, ty - 6, 28, 12);
      ctx.strokeStyle = '#2b3442';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cr.x - 5, ty + 6);
      ctx.lineTo(cr.x - 5, cr.hook);
      ctx.moveTo(cr.x + 5, ty + 6);
      ctx.lineTo(cr.x + 5, cr.hook);
      ctx.stroke();
      ctx.fillStyle = '#f2b632';
      ctx.fillRect(cr.x - 16, cr.hook - 5, 32, 6);
      ctx.restore();
      if (cr.box) this.sprite(cr.box.replace('!', ''), cr.x, cr.hook + BOX + 1, BOX_H, { shadow: false });
    });
    // The containers waiting on the quay.
    const [sx, sy] = h.stack;
    add(sx, sy, () => {
      const w = this.wob('haven');
      this.stack.forEach((art, i) => this.sprite(art, sx + (i % 2 ? 3 : -3), sy - i * BOX - w.lift, BOX_H, { shadow: i === 0 }));
    });
    // The lorries.
    for (const l of this.lorries) {
      const at = this.lorryAt(l);
      const moving = !l.parked && l.wait <= 0 && !(l.s === 0 && !l.loaded);
      add(at.x, at.y, () => this.sprite('vrachtwagen', at.x, at.y + (moving ? Math.sin(t * 18 + l.s) * 0.8 : 0), LORRY_H, { flip: at.left }));
      if (t - l.honk < 1.6) add(at.x, at.y + 1, () => this.bubble(this.ft.lines.honk?.[0] ?? 'Toet toet!', at.x, at.y - 84));
    }
    this.exhaust.forEach((m) =>
      add(m.x, m.y + 400, () => {
        const a = Math.min(1, m.age * 3) * (1 - m.age / 2.5) * 0.5;
        ctx.fillStyle = `rgba(110,110,115,${a})`;
        const r = (8 + m.age * 9) * m.big;
        ellipse(ctx, m.x, m.y, r * 0.75, r * 0.6);
        ctx.fill();
      }),
    );
  }

  /** The quay: grey concrete over the beach and into the sea, with a yellow edge, bollards and the crane's rails. */
  private drawQuay(inView: (x: number, y: number, pad?: number) => boolean) {
    const q = this.fd.harbour.quay;
    if (!inView(q.x + q.w / 2, q.y + q.h / 2, q.w)) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = 'rgba(20,50,90,.22)';
    ctx.beginPath();
    ctx.roundRect(q.x + 6, q.y + 10, q.w, q.h, 10);
    ctx.fill();
    ctx.fillStyle = '#b9bec4';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(q.x, q.y, q.w, q.h, 10);
    ctx.fill();
    ctx.stroke();
    // Slabs.
    ctx.strokeStyle = 'rgba(80,90,100,.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = q.x + 64; x < q.x + q.w - 10; x += 64) {
      ctx.moveTo(x, q.y + 4);
      ctx.lineTo(x, q.y + q.h - 4);
    }
    ctx.stroke();
    // The yellow edge along the water, and the rails the crane stands on.
    ctx.strokeStyle = '#f2c230';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(q.x + q.w - 8, q.y + 10);
    ctx.lineTo(q.x + q.w - 8, q.y + q.h - 8);
    ctx.lineTo(q.x + 12, q.y + q.h - 8);
    ctx.stroke();
    const [cx, cy] = this.fd.harbour.crane;
    ctx.strokeStyle = '#6b7380';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (const dy of [-8, 4]) {
      ctx.moveTo(cx - 90, cy + dy);
      ctx.lineTo(cx + 90, cy + dy);
    }
    ctx.stroke();
    // Bollards along the edge where the ship is tied up.
    for (const by of [q.y + 30, q.y + q.h - 40]) {
      ctx.fillStyle = '#3d4a5c';
      ellipse(ctx, q.x + q.w - 22, by, 9, 7);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---------- market ----------

  private marketOn(dt: number) {
    const k = this.jobOf('market');
    const open = this.reachedTask('market');
    const done = k >= 0 && isDoneFarm(this.def.jobs[k] as FarmJob, this.st.jobs[k]);
    if (open) {
      this.nextCustomer -= dt;
      const room = done ? 1 : 2;
      const here = this.customers.filter((c) => c.state !== 'go');
      // Someone whose wish now lies in the crates comes back for it straight away (and may wait in line).
      // Someone with more than one wish waits until all of it is there.
      const ready = this.orders().find((o) => this.orderReady(o.seed) && !this.customers.some((c) => c.back && c.seed === o.seed));
      if (ready && here.length < 3) this.comeShop(ready.seed, ready.kind, ready.name, true);
      else if (this.nextCustomer <= 0 && here.length < room && this.worthComing()) {
        this.nextCustomer = done ? 25 + Math.random() * 20 : 5;
        const seed = Math.floor(Math.random() * 100000);
        const kind = (['kid', 'adult', 'old', 'adult'] as const)[seed % 4];
        // Not a name that is on the order board or at the stall already: two Marks would be confusing.
        const taken = new Set([...this.orders().map((o) => o.name), ...this.customers.map((c) => c.name)]);
        const all = this.t.world.chatter.names[kind];
        const names = all.filter((n) => !taken.has(n));
        this.comeShop(seed, kind, (names.length ? names : all)[seed % (names.length || all.length)], false);
      }
    }
    for (const c of this.customers) {
      const goal = c.path[0];
      if (!goal) {
        if (c.state === 'come') c.state = 'wait';
        continue;
      }
      const d = dist(c.x, c.y, goal[0], goal[1]);
      const step = 95 * dt;
      c.flip = goal[0] < c.x;
      if (d <= step) {
        c.x = goal[0];
        c.y = goal[1];
        c.path.shift();
      } else {
        c.x += ((goal[0] - c.x) / d) * step;
        c.y += ((goal[1] - c.y) / d) * step;
      }
      c.phase += dt * 9;
    }
    this.customers = this.customers.filter((c) => !(c.state === 'go' && !c.path.length));
  }

  /** A customer walks up to the stall and joins the line. */
  private comeShop(seed: number, kind: Order['kind'], name: string, back: boolean) {
    const [sx, sy] = this.fd.stall;
    const spot = this.customers.filter((c) => c.state !== 'go').length;
    this.customers.push({
      x: 1400, y: 1900, look: randomLook(seed, kind), name, kind, seed, back,
      path: [[1400, 1760], [sx + 60 + spot * 70, sy + 90 + spot * 20]], state: 'come', deal: null, phase: 0, flip: false, happy: 0,
    });
  }

  private orders(): Order[] {
    return (this.f.orders ??= []);
  }

  /** How many customers have a wish on the order board (one wish may be several things). */
  private orderCount(): number {
    return new Set(this.orders().map((o) => o.seed)).size;
  }

  /** Everything this customer asked for lies in the stall. */
  private orderReady(seed: number): boolean {
    return this.orders().filter((o) => o.seed === seed).every((o) => this.has(o.art) >= o.n);
  }

  /** How many of a thing the stall has: as many as you brought. */
  private has(art: string): number {
    return this.f.stock[art] ?? 0;
  }

  /** What lies in the stall to sell now: priced, and not all kept for a wish on the order board. */
  private forSale(): string[] {
    return Object.keys(this.f.stock).filter((art) => PRICES[art] && this.free(art) > 0);
  }

  /** A new customer has something to come for: food in the stall, or room on the order board for a wish. */
  private worthComing(): boolean {
    return this.forSale().length > 0 || (this.orderCount() < MAX_ORDERS && this.wishes().length > 0);
  }

  /** What a customer may wish for now: what the farm makes, not on the board yet, and short in the stall. */
  private wishes(): string[] {
    return this.producible().filter((art) => !this.orders().some((o) => o.art === art) && this.free(art) < 3);
  }

  /** How many of a thing are free to sell: what is kept for a wish on the order board does not count. */
  private free(art: string, except?: number): number {
    const kept = this.orders().filter((o) => o.art === art && o.seed !== except).reduce((s, o) => s + o.n, 0);
    return Math.max(0, this.has(art) - kept);
  }

  /** What the farm can make (and so what a customer may wish for): your crops, the fruit, bread and eggs. */
  private producible(): string[] {
    const crops = this.fd.crops.map((c) => CROPS[c]?.item).filter((a) => a && PRICES[a]);
    return [...new Set([...crops, ...ORCHARD, 'brood', 'ei'])];
  }

  /** Where to get it, as a hint after a wish goes on the board. */
  private howTo(art: string): string {
    const H = this.ft.market.howTo;
    const thing = this.ft.market.names[art]?.[1] ?? art;
    const crop = Object.keys(CROPS).find((c) => CROPS[c].item === art);
    const how = crop ? H.crop : ORCHARD.includes(art) ? H.fruit : art === 'brood' ? H.brood : art === 'ei' ? H.ei : '';
    return fmt(how, { thing, crop: crop ? this.ft.crops[crop] ?? thing : thing });
  }

  /** The customer the market screen is about, with what they want. */
  marketDeal(): Deal | null {
    return this.serving?.deal ?? null;
  }

  /**
   * The market screen closed: `paid` when the sum was right, `order` when the stall did not have it and the
   * wish went on the order board, `later` when you closed it.
   */
  marketDone(result: 'paid' | 'order' | 'later' | 'swap'): boolean {
    const c = this.serving;
    this.serving = null;
    if (!c || !c.deal || result === 'later') return false;
    const leave = () => {
      c.state = 'go';
      c.happy = this.time;
      c.path = [[1400, 1760], [1400, 1960]];
      // The next one steps up.
      this.customers.filter((o) => o.state !== 'go').forEach((o, k) => o.path.push([this.fd.stall[0] + 60 + k * 70, this.fd.stall[1] + 90 + k * 20]));
    };
    const [sx, sy] = this.fd.stall;
    // Talked out of the milk or cheese: they buy vegetables (or fruit, eggs, bread) instead, a new sum on the same
    // screen; with none of those in the stall they come back another time.
    if (result === 'swap') {
      play('good');
      if (this.forSale().some((art) => !RARE.includes(art))) {
        c.deal = this.makeDeal(c, true);
        this.serving = c;
        return true;
      }
      c.bye = true;
      leave();
      this.note(fmt(this.ft.market.vegLater, { name: c.name }));
      return false;
    }
    if (result === 'order') {
      const items = c.deal.items;
      if (!c.back && this.orderCount() < MAX_ORDERS) for (const it of items) this.orders().push({ art: it.art, n: it.n, seed: c.seed, kind: c.kind, name: c.name });
      c.bye = true;
      leave();
      play('write');
      this.poked.set('stall', { t0: this.time, how: 'bounce' });
      this.note([fmt(this.ft.market.ordered, { name: c.name }), ...items.map((it) => this.howTo(it.art))].join(' '));
      this.save();
      return false;
    }
    for (const it of c.deal.items) if (this.f.stock[it.art]) this.f.stock[it.art] = Math.max(0, this.f.stock[it.art] - it.n);
    this.f.sold = [...new Set([...(this.f.sold ?? []), ...c.deal.items.map((it) => it.art)])];
    this.f.served += 1;
    if (c.back) {
      this.f.orders = this.orders().filter((o) => o.seed !== c.seed);
      this.note(fmt(this.ft.market.arranged, { name: c.name }));
    }
    leave();
    if (!this.count('market', sx, sy - 120)) {
      this.cheer(sx, sy - 100);
      this.earn(1, sx, sy - 120);
      this.save();
    }
    return false;
  }

  /** What was ever sold at the market (see Truck.tsx). */
  soldHere(): string[] {
    return this.f.sold ?? [];
  }

  /** The lorry screen closed: `finished` when every crate was sorted and its question answered. The first time is worth a point. */
  truckDone(finished: boolean) {
    const [lx, ly] = this.fd.harbour.stack;
    this.poked.set('haven', { t0: this.time, how: 'bounce' });
    if (!finished) return;
    this.cheer(lx, ly - 90);
    if (!this.f.truck) {
      this.f.truck = true;
      this.earn(1, lx, ly - 110);
    }
    this.save();
  }

  /** The compost screen closed: `fed` when every worm got its bite. The first time is worth a point. */
  compostDone(fed: boolean) {
    const [hx, hy] = this.fd.heap;
    this.poked.set('heap', { t0: this.time, how: 'bounce' });
    if (!fed) return;
    this.cheer(hx, hy - 80);
    if (!this.f.dove) {
      this.f.dove = true;
      this.earn(1, hx, hy - 100);
    }
    this.save();
  }

  /** Which fact about milk the milking screen starts with: a new one each time. */
  /** How many cheeses you made before: picks this cheese's questions. */
  cheeseRound(): number {
    return this.f.cheeses ?? 0;
  }

  milkFactNow(): number {
    return this.milkFact;
  }

  /** The milking screen closed: `full` when the bucket is full. Then it is in your hands. */
  milkDone(full: boolean) {
    const c = this.milking;
    this.milking = null;
    if (!c) return;
    c.wait = 1 + Math.random() * 2;
    if (!full) return;
    this.milkFact += 1;
    this.milkedAt.set(c, this.time);
    if (!this.s.carry) this.take('milk', 'melkemmer', c.x, c.y - 20);
    this.burst(c.x, c.y - 30, 8, '#ffffff');
    play('good');
  }

  /** The cheese screen closed: `made` when a cheese came out. It is yours to carry to the stall. */
  cheeseDone(made: boolean) {
    const [x, y] = this.dairyDoor();
    this.poked.set('dairy', { t0: this.time, how: 'bounce' });
    if (!made) return;
    this.f.milk = Math.max(0, (this.f.milk ?? 0) - VAT);
    this.f.cheeses = (this.f.cheeses ?? 0) + 1;
    this.cheer(x, y - 120);
    if (!this.s.carry) this.take('cheese', 'kaas', x, y - 40);
    else this.f.stock.kaas = (this.f.stock.kaas ?? 0) + 1;
    if (!this.count('cheese', x, y - 140)) this.save();
  }

  /** In front of the cheese dairy's door. */
  private dairyDoor(): [number, number] {
    const [x, y] = this.fd.dairy;
    return [x, y + 20];
  }

  /** A grazing cow that has milk (again). */
  private milkable(c: Walker): boolean {
    if (c.baby) return false;
    const at = this.milkedAt.get(c);
    return at === undefined || this.time - at > MILK_SECS;
  }

  /** Makes up what a customer wants, harder the more customers you helped. */
  private makeDeal(c: Customer, noDairy = false): Deal {
    const served = this.f.served;
    // Age (see state/age.ts): six and seven keep to counting and adding up, more slowly, and never have to
    // give change; nine and ten skip the very first, easiest customers.
    const g = grade();
    const usual = served < 2 ? 1 : served < 4 ? 2 : served < 5 ? 3 : 4 + (served % 2);
    const level = g <= 1 ? (served < 3 ? 1 : served < 6 ? 2 : 3) : Math.max(g >= 3 ? 2 : 1, usual);
    const coins = level === 1 ? [1, 2] : level === 2 ? [1, 2, 5] : [1, 2, 5, 10];
    const base = { name: c.name, look: c.look, coins, level };
    const stock = () => Object.fromEntries(Object.entries(this.f.stock).filter(([, n]) => n > 0));
    // Back for a wish: do you have it now?
    const mine = c.back ? this.orders().filter((o) => o.seed === c.seed) : [];
    if (mine.length) {
      // What is still short first: that is what they ask about.
      const items = mine.map((o) => ({ art: o.art, n: o.n, price: PRICES[o.art] })).sort((a, b) => Number(this.has(a.art) >= a.n) - Number(this.has(b.art) >= b.n));
      const total = items.reduce((s, it) => s + it.n * it.price, 0);
      if (!this.orderReady(c.seed)) return { ...base, items, missing: true, back: true, stock: stock() };
      return { ...base, items, back: true, pays: level >= 4 ? (total < 10 ? 10 : 20) : undefined };
    }
    // Sometimes they want something the stall does not have (enough of): you can't sell it, but you can grow it.
    // With nothing in the stall at all, that is what they came for.
    const wishes = this.wishes();
    const pool = this.forSale().filter((art) => !noDairy || !RARE.includes(art));
    // Now and then milk, cheese or (once the slaughterhouse is open) meat, when the stall has not got (enough of)
    // it: no wish, you can offer vegetables.
    const dairy = [...DAIRY, ...(this.reachedTask('butcher') ? MEATS : [])].filter((art) => this.free(art) < 2);
    if (!noDairy && !c.back && served >= 1 && dairy.length && Math.random() < DAIRY_ASK) {
      const art = dairy[Math.floor(Math.random() * dairy.length)];
      return { ...base, items: [{ art, n: Math.max(this.free(art) + 1, 1 + Math.floor(Math.random() * 2)), price: PRICES[art] }], missing: true, swap: true, stock: stock() };
    }
    const wish = !noDairy && (!pool.length || (served >= 1 && Math.random() < 0.35));
    const wishFor = (from: string[]) => {
      const one = (art: string) => ({ art, n: Math.max(this.free(art) + 1, 1 + Math.floor(Math.random() * 2)), price: PRICES[art] });
      const art = from[Math.floor(Math.random() * from.length)];
      const items = [one(art)];
      // After the first few customers a wish is often two things, from different corners of the island when it
      // can be (carrots from the beds and apples from the orchard, or an egg from the hen house): a little errand.
      // The second thing is anything the island makes, not only what the stall is short of (a few at most).
      const others = this.producible().filter((a) => a !== art && !this.orders().some((o) => o.art === a) && this.free(a) < 4);
      const corner = (a: string) => (ORCHARD.includes(a) ? 'fruit' : a === 'ei' || a === 'brood' ? a : 'bed');
      const far = others.filter((a) => corner(a) !== corner(art));
      if (served >= 2 && others.length && Math.random() < 0.6) {
        const from2 = far.length ? far : others;
        items.push(one(from2[Math.floor(Math.random() * from2.length)]));
      }
      return { ...base, items, missing: true, stock: stock() };
    };
    if (wish && this.orderCount() < MAX_ORDERS && wishes.length) return wishFor(wishes);
    // The stall sold out while they stood in line, and the order board is full: they ask, and go home without.
    if (!pool.length) return wishFor(wishes.length ? wishes : this.producible());
    // What lies in the stall (as far as it is not kept for a wish). Milk and cheese only now and then.
    const pick = (cheap: number, not: string[] = []) => {
      const left = pool.filter((art) => !not.includes(art));
      const ok = left.filter((art) => PRICES[art] <= cheap);
      const some = ok.length ? ok : left;
      const plain = some.filter((art) => !RARE.includes(art));
      const from = plain.length && Math.random() >= DAIRY_ODDS ? plain : some;
      return from[Math.floor(Math.random() * from.length)];
    };
    const items: Deal['items'] = [];
    // Never more than lies in the stall.
    const add = (art: string, n: number) => items.push({ art, n: Math.min(n, this.free(art)), price: PRICES[art] });
    const max = level === 1 ? 6 : level === 2 ? 10 : level === 3 ? 18 : level === 4 ? 9 : 17;
    if (level === 1) {
      const art = pick(2);
      if (art) add(art, 2 + Math.floor(Math.random() * 2));
    } else {
      // Two or three kinds, as far as the stall has them.
      const kinds = Math.min(pool.length, level >= 3 ? 2 + Math.floor(Math.random() * 2) : 2);
      while (items.length < kinds) {
        const art = pick(4, items.map((it) => it.art));
        if (!art) break;
        add(art, 1 + Math.floor(Math.random() * (level >= 3 ? 3 : 2)));
      }
    }
    // Not more than the level can count to.
    let total = items.reduce((s, it) => s + it.n * it.price, 0);
    while (total > max) {
      const big = items.reduce((a, b) => (a.n * a.price >= b.n * b.price ? a : b));
      if (big.n > 1) big.n -= 1;
      else items.splice(items.indexOf(big), 1);
      total = items.reduce((s, it) => s + it.n * it.price, 0);
    }
    const pays = level >= 4 ? (total < 10 ? 10 : 20) : undefined;
    return { ...base, items, pays };
  }

  // ---------- the tractor ----------

  private park() {
    if (!this.driving) return;
    this.driving = false;
    this.f.tractor = [this.p.x, this.p.y];
    this.p.x += this.p.flip ? 64 : -64;
    if (!this.walkable(this.p.x, this.p.y)) this.p.x = this.f.tractor[0];
    this.p.y += 10;
    this.hopAt = this.time;
    play('clunk');
    this.save();
  }

  protected override riding(): string | null {
    return this.driving ? 'tractor' : super.riding();
  }

  /** On the tractor the engine runs instead of your feet: softly while it stands, higher the faster it drives. */
  protected override moveSound() {
    if (!this.driving) return super.moveSound();
    if (this.paused) return;
    const go = Math.min(1, Math.hypot(this.vel.x, this.vel.y) / this.speed());
    hum('engine', 0.45 + go * 0.45, 1 + go * 0.6);
  }

  /** What picking up (or putting down) the farm's own things sounds like. */
  protected override carrySound(item: Carry): SoundName {
    if (item.kind !== 'thing' || !item.tag.startsWith(tagOf(''))) return super.carrySound(item);
    const id = item.tag.slice(tagOf('').length);
    if (id === 'egg') return 'tok';
    if (id.startsWith('crop-') || id.startsWith('fruit-')) return 'pluck';
    if (id === 'flour' || id === 'meat') return 'thud';
    if (id === 'ladybugs') return 'clink';
    return super.carrySound(item);
  }

  /** The shovel in the compost and the jar of ladybugs have a sound of their own. */
  protected override actSound(kind: 'dig' | 'pour' | 'dip' | 'turn' | 'shake', dur: number, item: Held) {
    const art = item.kind === 'thing' ? item.art : '';
    if (art === 'compost') return play(kind === 'dip' ? 'dig' : 'squish');
    // Filling the bucket: a scoop of compost for each clump that goes in.
    if (art === BUCKET && kind === 'dip') {
      for (let k = 0; k < FILL_CLUMPS; k++) play(k % 2 ? 'squish' : 'dig', { at: 0.12 + k * ((FILL - 0.5) / FILL_CLUMPS), vol: 0.55 });
      return;
    }
    super.actSound(kind, dur, item);
    if (art === 'lieveheersbeestjes') play('flutter', { at: 0.3 });
  }

  /** Diving into the heap, opening a container, peeking into the insect hotel. */
  protected override openSound(p: Poke): SoundName {
    return p.key === 'heap' ? 'squish' : p.key === 'haven' ? 'clunk' : p.key === 'hotel' ? 'knock' : super.openSound(p);
  }

  protected override speed(): number {
    return super.speed() * (this.driving ? 1.6 : 1);
  }

  protected override inertia(): number {
    return this.driving ? 3.2 : super.inertia();
  }

  protected override beforeAction(a: Inter) {
    const op = a.kind === 'isle' ? a.isle?.op : undefined;
    if (this.driving && (!op || !SEATED.has(op))) this.park();
    if (!this.driving) super.beforeAction(a);
  }

  /** The player on the tractor: the kid on the seat, the tractor over the legs. */
  protected override drawRider(x: number, gy: number, held?: () => void) {
    if (!this.driving) return super.drawRider(x, gy, held);
    this.drawTractor(x, gy, Math.cos(this.heading) < 0, true, held);
  }

  private drawTractor(x: number, gy: number, flip: boolean, driver: boolean, held?: () => void) {
    const ctx = this.ctx;
    const H = 92;
    const bump = driver && this.p.moving ? Math.sin(this.rideDist * 0.12) * 1.5 : 0;
    // Driving up or down the screen: the tractor from the front or from behind, like the bike.
    const hy = driver ? Math.sin(this.heading) : 0;
    if (Math.abs(hy) > 0.82 && this.imgs.get(hy > 0 ? 'trekker-d' : 'trekker-u')?.naturalWidth) {
      this.drawTractorEnd(x, gy, hy > 0, bump, held);
      return;
    }
    if (driver && this.f.beds.some((b) => b.soil === 0)) this.drawPlough(x, gy, flip);
    ctx.save();
    ctx.translate(x, gy);
    if (!driver) {
      this.tractorSide(H, flip, bump, true, 'home');
      ctx.restore();
      return;
    }
    // Sitting on the seat, in front of the backrest (the left of the picture when it drives to the right):
    // the doll's riding pose has its hips 16 above its own (0, 0), its legs still (no pedals on a tractor).
    // The steering wheel goes up to where the hand is, on a longer column, so the driver holds it.
    const top = H * (this.foot.get('trekker') ?? 0) - H;
    const hips: [number, number] = [-H / 2 + TRACTOR_SEAT[0] * H, top + TRACTOR_SEAT[1] * H];
    const hand = rideHand(this.look) ?? [20.5, -31];
    const grip: [number, number] = [hips[0] + hand[0] + 2, hips[1] + 16 + hand[1] + 3];
    this.tractorSide(H, flip, bump, true, grip);
    const sx = (flip ? -1 : 1) * hips[0];
    drawPerson(ctx, sx, hips[1] + 16 + bump, this.look, { facing: 'side', flip, phase: 1.2, moving: false, time: this.time, ride: true }, held);
    // The tractor once more, but only below the seat: the fender and the bonnet go over the legs,
    // so the driver sits down in it instead of dangling over the wheel.
    ctx.save();
    ctx.beginPath();
    ctx.rect(-H, hips[1] + 5 + bump, H * 2, H);
    ctx.clip();
    this.tractorSide(H, flip, bump, false, null);
    ctx.restore();
    ctx.restore();
    if (driver && this.p.moving && Math.random() < 0.08) {
      // A little cloud of dust behind the wheels.
      this.burst(x + (flip ? 40 : -40), gy - 6, 2, '#c9a76e');
    }
  }

  /**
   * The tractor from the side, standing on (0, 0): its body (`trekker-body`, the picture without
   * wheels) over two wheels that turn as far as it drives. Without those pictures, the whole one.
   */
  private tractorSide(H: number, flip: boolean, bump: number, shadow: boolean, steer: 'home' | [number, number] | null) {
    const ctx = this.ctx;
    const body = this.imgs.get('trekker-body');
    const wheel = this.imgs.get('trekker-wheel');
    if (!body?.naturalWidth || !wheel?.naturalWidth) {
      this.sprite('trekker', 0, bump * 0.4, H, { flip, shadow });
      return;
    }
    if (shadow) {
      ctx.fillStyle = 'rgba(20,40,60,.18)';
      ellipse(ctx, 0, 0, H * 0.36, H * 0.05 + 4);
      ctx.fill();
    }
    // The body and wheels use the frame of the whole picture, and its empty strip at the bottom.
    const top = H * (this.foot.get('trekker') ?? 0) - H;
    ctx.save();
    if (flip) ctx.scale(-1, 1);
    for (const w of TRACTOR_WHEELS) {
      const r = w.r * H;
      ctx.save();
      ctx.translate(-H / 2 + w.x * H, top + w.y * H);
      ctx.rotate(this.tractorRoll / r); // rolling: as far round as the ground goes by, while driven
      ctx.drawImage(wheel, -r, -r, r * 2, r * 2);
      ctx.restore();
    }
    ctx.drawImage(body, -H / 2, top + bump * 0.4, H, H);
    const wheelPic = this.imgs.get('trekker-steer');
    if (steer && wheelPic?.naturalWidth) {
      // The steering wheel, moved from its own place to `steer` (the driver's hand), with the column
      // drawn longer from where it comes out of the bonnet.
      const c = STEER;
      const home: [number, number] = [-H / 2 + c.center[0] * H, top + c.center[1] * H];
      const [dx, dy] = steer === 'home' ? [0, 0] : [steer[0] - home[0], steer[1] - home[1]];
      const lift = bump * 0.4;
      if (dx || dy) {
        const ax = -H / 2 + c.attach[0] * H;
        const ay = top + c.attach[1] * H + lift;
        ctx.lineCap = 'round';
        for (const [colour, width] of [[INK, 5], ['#a7b0bb', 2.2]] as const) {
          ctx.strokeStyle = colour;
          ctx.lineWidth = width;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(ax + dx, ay + dy);
          ctx.stroke();
        }
      }
      ctx.drawImage(wheelPic, -H / 2 + c.crop.x * H + dx, top + c.crop.y * H + dy + lift, c.crop.w * H, c.crop.h * H);
    }
    ctx.restore();
  }

  /**
   * The tractor coming towards you (`trekker-d`) or driving away (`trekker-u`), the driver
   * sitting up in it: drawn first, so the bonnet or the backrest hides the legs.
   */
  private drawTractorEnd(x: number, gy: number, towards: boolean, bump: number, held?: () => void) {
    const ctx = this.ctx;
    const H = 92;
    const art = towards ? 'trekker-d' : 'trekker-u';
    const top = H * (this.foot.get(art) ?? 0) - H;
    // Where the seat is in the picture, as a part of its height (measured on both pictures).
    const seat = top + H * (towards ? 0.36 : 0.42);
    ctx.save();
    ctx.translate(x, gy);
    // The tractor rocks a little from side to side as it drives over the bumps.
    ctx.rotate(this.p.moving ? Math.sin(this.rideDist * 0.09) * 0.025 : 0);
    // Feet 13 under the hips, so the hips are on the seat.
    drawPerson(ctx, 0, seat + 13 + bump, this.look, { facing: towards ? 'down' : 'up', flip: false, phase: 0, moving: false, time: this.time }, held);
    this.sprite(art, 0, bump * 0.4, H);
    ctx.restore();
    if (this.p.moving && Math.random() < 0.08) this.burst(x, gy - 4, 2, '#c9a76e');
  }

  // ---------- talking ----------

  protected override talk(id: string, a: Inter) {
    const task = this.task();
    const j = this.active();
    const lines = this.ft.lines;
    if (id === 'bram' && task === 'plough' && !this.f.key) {
      this.say('bram', lines.key ?? [], () => {
        this.f.key = true;
        play('clank', { vol: 0.6 });
        play('good', { at: 0.15 });
        this.flights.push({ t0: this.time, dur: 0.45, from: { x: a.x, y: a.y - 34 }, to: () => this.hands(), item: { kind: 'tool', art: 'sleutel' } });
        this.catching = this.time + 0.45;
        this.hopAt = this.time;
        this.save();
      });
      return;
    }
    if (id === 'bram' && task === 'herd' && !this.st.tools.includes(j)) {
      this.say('bram', lines.clover ?? [], () => {
        this.st.tools.push(j);
        play('clank', { vol: 0.6 });
        play('good', { at: 0.15 });
        this.flights.push({ t0: this.time, dur: 0.45, from: { x: a.x, y: a.y - 34 }, to: () => this.hands(), item: { kind: 'tool', art: 'emmer-klaver' } });
        this.catching = this.time + 0.45;
        this.save();
      });
      return;
    }
    super.talk(id, a);
  }

  /** The farm's pick-ups that get a sum first now and then (see Engine.sumGate). */
  protected override pickupArt(a: Inter): string | null {
    if (a.kind !== 'isle') return super.pickupArt(a);
    const act = a.isle!;
    const busy = this.s.carry !== null;
    switch (act.op) {
      case 'egg': return busy ? null : 'ei-los';
      case 'packet': return `zaad-${act.id}`;
      case 'scrap': return busy ? null : this.fd.scraps[act.i!]?.art ?? null;
      case 'pick': {
        const b = this.f.beds[act.i!];
        return !busy && b?.crop ? CROPS[b.crop].item : null;
      }
      case 'ladybugs': return busy ? null : 'g-ladybug';
      case 'flour': return busy ? null : 'meel';
      case 'bread': return busy ? null : 'brood';
    }
    return super.pickupArt(a);
  }

  /** What else a sum may count on the farm: what grows here and what the hens and the compost give. */
  protected override sumThings(): string[] {
    return [...new Set(Object.values(CROPS).map((c) => c.item)), 'ei', 'eggshell', 'g-apple', 'kip', 'koe', 'schaap'];
  }

  protected override idleTool(): Held | null {
    const j = this.active();
    if (this.task() === 'herd' && this.st.tools.includes(j)) return { kind: 'tool', art: 'emmer-klaver' };
    // The tractor key from Bram: in your hand until you are on the tractor (then it is in the ignition).
    if (this.task() === 'plough' && this.f.key && !this.driving) return { kind: 'tool', art: 'sleutel' };
    return super.idleTool();
  }

  /** How often hard earth was tapped since its line last showed: the line comes back every few taps. */
  private hardTaps = 0;

  /** A bag of seeds you click: walk round to the front of the cart, under that bag, not into the cart. */
  protected override standFor(a: Inter): [number, number] | null {
    if (a.isle?.op !== 'packet' || !a.isle.id) return null;
    const [cx, cy] = this.fd.seeds;
    const [bx] = this.packetAt(this.fd.crops.indexOf(a.isle.id));
    return [Math.max(cx - 80, Math.min(cx + 60, bx)), cy + 36];
  }

  /**
   * A tap on a hard, unploughed bed: the earth answers with a dull thud and a puff of dust every time,
   * and says why (and what to do) on the first tap and then at least once in every few.
   */
  protected override tapGround(x: number, y: number) {
    if (this.driving) return;
    const i = this.fd.beds.findIndex(([bx, by]) => Math.abs(x - bx) < BED.w / 2 && Math.abs(y - by) < BED.h / 2);
    const b = this.f.beds[i];
    if (!b || b.soil !== 0 || b.crop) return;
    play('thud', { vol: 0.5 });
    this.burst(x, y, 5, '#c2a77a');
    if (this.hardTaps++ % 3) return;
    const H = this.ft.hints;
    this.hint((this.task() === 'plough' && !this.f.key ? H.hardNoKey : H.hardGround) ?? '');
  }

  // ---------- what can be done ----------

  protected override offers(offer: Offer, at: { x: number; y: number } = this.p) {
    this.farmOffers(offer, at);
    // Pushing the wheelbarrow: what is in it can be handed over where it is needed, as if you carried it.
    const load = this.barrowLoad();
    if (this.holding() !== 'barrow' || !load.length) return;
    const barrow = this.s.carry;
    const seen = new Set<string>();
    // Nothing for sale in it? At the stall it says why, as for the thing in your hands (wheat: to the mill first).
    const forSale = load.some((c) => this.sellableId(this.idOf(c)));
    let told = false;
    load.forEach((c, k) => {
      if (seen.has(this.idOf(c))) return;
      seen.add(this.idOf(c));
      this.s.carry = c;
      this.farmOffers((kind, x, y, range, extra) => {
        if (kind !== 'isle' || !extra?.isle) return;
        const op = extra.isle.op;
        if (op === 'nosale' && (forSale || told)) return;
        if (op === 'nosale') told = true;
        if (FROM_BARROW.has(op) || op === 'nosale') offer(kind, x, y, range, { ...extra, isle: { ...extra.isle, from: k } });
      }, at);
    });
    this.s.carry = barrow;
  }

  private farmOffers(offer: Offer, at: { x: number; y: number } = this.p) {
    // While Anna is waiting for your flour, or holds out the bread, pressing her does that instead of a chat.
    const annaWants = this.reachedTask('harvest') && (this.holding() === 'flour' || (this.s.carry === null && this.f.bread > 0));
    // In the kitchen job, Anna herself takes you in: pressing her opens the kitchen (as the farmhouse door does).
    const kitchen = this.kitchenJob();
    // With the crate of meat in your hands (or waiting in his shop), pressing Ruud hands it over, not a chat.
    const ruudWants = !!this.fd.slaughter && !!this.fd.butcher && !this.inside && !this.ruudTrip && (this.holding() === 'meat' || this.meatIn);
    super.offers((kind, x, y, range, extra) => {
      if (extra?.isle?.op === 'talk' && extra.isle.id === 'ruud' && ruudWants) return;
      if (extra?.isle?.op === 'talk' && extra.isle.id === 'anna') {
        if (annaWants) return;
        if (kitchen) return offer(kind, x, y, range, { ...extra, isle: { ...extra.isle, op: 'enter', i: 0, label: kitchen.label } });
      }
      offer(kind, x, y, range, extra);
    });
    /** The point of a bed nearest to the player (or the mouse): the whole bed counts, not just its middle. */
    const bed = (i: number): [number, number, number] => {
      const [bx, by] = this.fd.beds[i];
      return [Math.max(bx - BED.w / 2, Math.min(bx + BED.w / 2, at.x)), Math.max(by - BED.h / 2, Math.min(by + BED.h / 2, at.y)), 46];
    };
    const f = this.f;
    const fd = this.fd;
    const L = this.ft.labels;
    const hold = this.holding();
    const busy = this.s.carry !== null;
    const isle = (x: number, y: number, range: number, op: string, label: string, art: string, tall: number, extra: { i?: number; id?: string; done?: number; of?: number; person?: boolean } = {}) => {
      // The picture of the thing itself says how wide it is, so its corners can be tapped too
      // (with full hands the thing is named in `id`).
      const pic = THING[op === 'full' ? extra.id ?? '' : op];
      offer('isle', x, y, range, { isle: { op, job: this.active(), label, art, tall, wide: pic && this.artWide(pic[0], pic[1]), ...extra } });
    };
    /**
     * Something you need free hands for. With your hands full it still answers when you press it (a little
     * less eagerly than what you can do with what you hold): it tells you to put that away first.
     */
    const hands = (x: number, y: number, range: number, op: string, label: string, art: string, tall: number, extra: { i?: number; id?: string; done?: number; of?: number; person?: boolean } = {}) =>
      busy && !this.barrowTakes(BARROW_OPS[op] ?? '') ? isle(x, y, range * 0.6, 'full', label, art, tall, { ...extra, id: op }) : isle(x, y, range, op, label, art, tall, extra);

    // The tractor: get on once you have the key, get off anywhere.
    // Getting off only shows once the tractor stands still, not while you drive.
    if (this.driving) {
      if (!this.p.moving) offer('isle', this.p.x, this.p.y, 1, { isle: { op: 'park', job: this.active(), label: L.park, art: 'trekker', tall: 96 } });
    } else if (f.key) isle(f.tractor[0], f.tractor[1], 70, 'drive', L.drive, 'trekker', 92);

    // Eggs in the coop.
    f.eggs.forEach(([x, y], i) => hands(x, y, 44, 'egg', L.egg, 'ei-los', 26, { i }));
    // Shoo a bird off the seeds.
    this.birds.forEach((k, i) => k.flee < 0 && isle(...bed(k.bed), 'shoo', L.shoo, 'g-bird', 50, { i }));

    // Sowing and watering: from the sowing job on, always.
    if (this.reachedTask('sow')) {
      // The bags on the cart: take one straight off it (with another bag in your hands, you swap).
      // You take a bag from the front of the cart: standing behind it or beside it, no bag button stays up.
      // (The mouse can still point at any bag from anywhere.)
      // A bag you clicked is handed to you wherever you end up by the cart, also beside or behind it.
      const asked = this.want?.includes('|packet|') ?? false;
      // With a bag in your hands, just standing by the cart offers no other bag: you swap only by
      // pointing at (or clicking) the bag you want, so walking past with your seeds lights nothing up.
      const behind = at === this.p && !asked && (!!hold?.startsWith('packet-') || at.y < fd.seeds[1] - 10 || Math.abs(at.x - fd.seeds[0]) > CART_H * 0.55);
      fd.crops.forEach((crop, k) => {
        if (hold === `packet-${crop}` || behind) return;
        const [x, y] = this.packetAt(k);
        // A bag on a higher shelf is higher up, not further away: it is in reach as far from the cart as the front ones.
        const reach = 150 + Math.max(0, this.packetAt(0)[1] - y);
        (busy && !hold?.startsWith('packet-') ? hands : isle)(x, y, reach, 'packet', fmt(L.packet, { crop: this.ft.crops[crop] }), `zaad-${crop}`, BAG_H, { id: crop });
      });
      if (hold?.startsWith('packet-')) {
        f.beds.forEach((b, i) => b.soil > 0 && !b.crop && isle(...bed(i), 'sow', L.sow, `zaad-${hold.slice(7)}`, 30, { i, done: SEEDS - this.seedLeftNow(), of: SEEDS }));
        // A bed gone hard again: you only find out when you try to sow in it. (On the tractor you just
        // drive over it: that ploughs it, and you stay on.)
        if (!this.driving) f.beds.forEach((b, i) => b.soil === 0 && !b.crop && this.reachedTask('harvest') && isle(...bed(i), 'hard', L.sow, `zaad-${hold.slice(7)}`, 30, { i }));
      }
      const can = hold?.startsWith('can-') ? Number(hold.split('-')[1]) : 0;
      // The barrel fills the can you bring; without the can, it tells you to fetch it.
      if (hold?.startsWith('can-')) {
        if (can < CAN) fd.barrels.forEach(([x, y], i) => isle(x, y, 60, 'fill', L.fill, 'watering-can', 70, { i }));
      } else if (!busy) fd.barrels.forEach(([x, y], i) => isle(x, y, 60, 'needcan', L.fill, 'regenton', 74, { i }));
      // Any bed with something growing in it can have water, also when it is still wet (or it rains).
      if (can > 0) f.beds.forEach((b, i) => b.crop && b.grow < 1 && isle(...bed(i), 'water', L.water, 'watering-can', 40, { i, done: CAN - can, of: CAN }));
    }

    // Compost.
    if (this.reachedTask('compost')) {
      const [hx, hy] = fd.heap;
      if (f.heap < LOADS) {
        // The scraps lying about the farm, each one until it is on the heap.
        fd.scraps.forEach((sc, k) => !this.scrapUsed(k) && hands(sc.at[0], sc.at[1], 56, 'scrap', this.scrapLabel(sc.art), sc.art, 50, { i: k }));
        if (hold?.startsWith('scrap-')) isle(hx, hy, 80, 'heap', L.heap, fd.scraps[Number(hold.slice(6))].art, 100, { done: f.heap, of: LOADS });
      } else if (f.heap < LOADS + TURNS) {
        hands(hx, hy, 80, 'turn', L.turn, 'shovel', 100, { done: f.heap - LOADS, of: TURNS });
      } else {
        // Only while a bed still wants compost: after that the heap is for looking at the worms again.
        // One bucket at a time: with the bucket put down somewhere, the heap sends you to it.
        // You bring the empty bucket, the heap fills it; without the bucket it tells you to fetch it.
        // With the empty bucket in your hands the heap always fills it.
        if (hold === 'bucket') isle(hx, hy, 80, 'scoop', L.scoop, 'compost', 100);
        else if (!busy && f.beds.some((b) => b.soil === 1)) isle(hx, hy, 80, 'needbucket', L.scoop, 'composthoop-klaar', 100);
        if (hold === 'compost') f.beds.forEach((b, i) => b.soil === 1 && isle(...bed(i), 'spread', L.spread, 'compost', 30, { i, done: SCOOP - this.scoopLeftNow(), of: SCOOP }));
      }
    }

    // Aphids: the ladybugs, or the poison (which you are told not to use).
    if (this.reachedTask('pests') && f.beds.some((b) => b.bugs)) {
      const [bx, by] = fd.bugs;
      // An empty jar without ladybugs running about (after a reload): let them out again.
      if (hold === 'jar' && !this.loose.length) isle(bx, by, 60, 'ladybugs', L.ladybugs, 'pot-leeg', 80);
      else if (hold !== 'jar' && hold !== 'ladybugs') hands(bx, by, 60, 'ladybugs', L.ladybugs, 'pot-leeg', 80);
      const [px, py] = fd.poisons[0].at;
      if (!busy) isle(px, py, 50, 'poison', L.poison, 'gifspuit', 50);
      if (hold === 'ladybugs') f.beds.forEach((b, i) => b.bugs && isle(...bed(i), 'free', L.free, 'lieveheersbeestjes', 40, { i, done: Math.ceil((LADYBUGS - this.jarLeftNow()) / PER_BED), of: LADYBUGS / PER_BED }));
    }

    // The aphids are gone: the poison spray was not needed, so it goes away, into the red box for chemical waste.
    if (this.aphidsGone()) {
      fd.poisons.forEach((p, k) => this.poisonHome(k) && hands(p.at[0], p.at[1], 44, 'takepoison', L.takePoison ?? '', p.art, 46, { i: k }));
      if (hold?.startsWith('poison-')) isle(fd.chemo[0], fd.chemo[1], 70, 'chemo', L.chemo ?? '', fd.poisons[Number(hold.slice(7))].art, 60);
    }

    // Fruit from the orchard: pick one at a time (from the harvest on).
    if (this.reachedTask('harvest')) {
      const room = hold === 'barrow' && this.barrowLoad().length < BARROW;
      fd.orchard.forEach(([x, y], i) => (f.fruit?.[i] ?? 0) > 0 && (room ? isle : hands)(x, y, 70, 'fruit', L.pick, ORCHARD[i % ORCHARD.length], TREE_H, { i }));
    }

    // Harvest, the mill, the kitchen, the crates.
    if (this.reachedTask('harvest')) {
      // Pushing the wheelbarrow: what you pick goes straight into it.
      const room = hold === 'barrow' && this.barrowLoad().length < BARROW;
      f.beds.forEach((b, i) => this.ripe(b) && (room ? isle : hands)(...bed(i), 'pick', L.pick, CROPS[b.crop!].item, CROPS[b.crop!].h, { i }));
      // A bed emptied by the harvest, with free hands: tap it and it tells what it needs (new compost, then seeds).
      if (!busy) f.beds.forEach((b, i) => !b.crop && b.soil === 1 && isle(...bed(i), 'empty', L.empty ?? '', 'compost', 30, { i }));
      const [mx, my] = fd.mill;
      if (hold === 'crop-schoof') isle(mx + 30, my, 90, 'mill', L.mill, 'schoof', 200);
      const [fx, fy] = this.flourSpot();
      if (f.flour > 0 && hold !== 'crop-schoof') hands(fx, fy, 60, 'flour', L.flour, 'meel', 46);
      // Anna bakes: you hand her the flour, and she gives you the bread.
      const [ax, ay] = this.anna();
      if (hold === 'flour' && !this.annaTrip) isle(ax, ay, 66, 'bake', L.bake, 'meel', 110);
      if (f.bread > 0 && hold !== 'flour') hands(ax, ay, 66, 'bread', L.bread, 'brood', 110);
    }
    // Something in your hands and the wheelbarrow standing about with room in it: drop it in.
    const lyingBarrow = this.barrowLying();
    if (lyingBarrow && this.barrowFits(this.s.carry) && this.s.carry?.kind === 'thing') isle(lyingBarrow.x, lyingBarrow.y, 60, 'tobarrow', L.tobarrow ?? '', this.s.carry.art, 50);
    // Standing still with a loaded wheelbarrow: tip it out on the ground (when nothing else is right here to do).
    const tip = this.barrowLoad()[0];
    if (hold === 'barrow' && tip?.kind === 'thing' && !this.p.moving) offer('isle', this.p.x, this.p.y, 1, { isle: { op: 'tipout', job: this.active(), label: L.tipout ?? '', art: tip.art, tall: 40 } });
    // The wheelbarrow at the stall: everything in it that is for sale goes into the crates at once.
    const forSale = this.barrowLoad().filter((c) => this.sellableId(this.idOf(c)));
    if (hold === 'barrow' && forSale.length && forSale[0].kind === 'thing') isle(fd.stall[0], fd.stall[1], 110, 'unload', L.unload ?? '', forSale[0].art, STALL_H);
    const sellable = hold === 'egg' || hold === 'bread' || hold === 'cheese' || (hold === 'meat' && this.extraMeat()) || hold?.startsWith('fruit-') || (hold?.startsWith('crop-') && hold !== 'crop-schoof');
    if (sellable) {
      const art = this.s.carry?.kind === 'thing' ? this.s.carry.art : 'kist';
      // Its crate full already: you only find out there, and it stays in your hands.
      const full = hold !== 'meat' && this.crateFull(art);
      isle(fd.stall[0], fd.stall[1], 110, full ? 'stallfull' : 'crate', L.crate, art, STALL_H, full ? { id: art } : {});
    }

    // Something that is not for sale, brought to the stall: it says where it should go instead.
    if (busy && !sellable && hold !== 'barrow') isle(fd.stall[0], fd.stall[1], 110, 'nosale', L.nosale ?? '', this.s.carry?.kind === 'thing' ? this.s.carry.art : 'kist', STALL_H);

    // Holding something you cannot use now? Put it back where it came from, so your hands are free again.
    const back = (x: number, y: number, range: number, art: string, tall: number) => isle(x, y, range, 'putback', L.putBack, art, tall);
    if (hold?.startsWith('can-')) fd.barrels.forEach(([x, y]) => back(x, y, 60, 'watering-can', 70));
    if (hold?.startsWith('packet-')) {
      const [x, y] = this.packetAt(fd.crops.indexOf(hold.slice(7)));
      back(x, y, 150, `zaad-${hold.slice(7)}`, BAG_H);
    }
    if (hold?.startsWith('scrap-')) {
      const sc = fd.scraps[Number(hold.slice(6))];
      back(sc.at[0], sc.at[1], 56, sc.art, 50);
    }
    if (hold === 'ladybugs') back(fd.bugs[0], fd.bugs[1], 60, 'lieveheersbeestjes', 80);
    if (hold === 'jar') back(fd.bugs[0], fd.bugs[1], 60, 'pot-leeg', 80);
    if (hold === 'flour') back(...this.flourSpot(), 60, 'meel', 46);

    // The cows.
    if (this.task() === 'herd' && this.st.tools.includes(this.active()) && this.cowsInside() > 0 && this.following.length < 2) {
      const [sx, sy] = this.stableDoor();
      hands(sx, sy, 80, 'call', L.call, 'koe', 120);
    }

    // The cheese dairy: milk a cow in the meadow, carry the bucket to the vat; a full vat makes a cheese inside.
    if (this.reachedTask('cheese')) {
      const [dx, dy] = this.dairyDoor();
      const milk = f.milk ?? 0;
      if (milk < VAT && this.nextBeast() !== 'cow') this.grazing.forEach((c, i) => this.milkable(c) && hands(c.x, c.y, 60, 'milk', L.milk, 'koe', 74, { i }));
      if (hold === 'milk' && milk < VAT) isle(dx, dy, 100, 'vat', L.vat, 'melkemmer', 210, { done: milk, of: VAT });
      // Without a full vat the door still says what it is for: pressing it tells you to milk a cow first.
      if (milk >= VAT || hold !== 'milk') hands(dx, dy, 100, 'cheese', L.cheese, 'kaasmakerij', 210);
    }

    // The duck house by the pond, and the ducks.
    this.duckOffers(isle);

    // The slaughterhouse and the butcher's.
    this.butcherOffers(isle, hands, offer);

    // The market stall.
    if (this.reachedTask('market')) {
      // Every waiting customer can be pressed (or clicked) to help them.
      this.customers.forEach((c, i) => c.state === 'wait' && hands(c.x, c.y, 70, 'serve', L.serve, faceOf(c.look), 100, { i, person: true }));
    }
  }

  protected override isleAct(a: Inter) {
    const from = a.isle?.from;
    if (from === undefined || this.holding() !== 'barrow') return this.farmAct(a);
    // Out of the wheelbarrow: for a moment it is as if you carried it, then you push the wheelbarrow again.
    const s = this.s;
    const barrow = s.carry;
    const load = this.barrowLoad();
    const item = load.splice(from, 1)[0];
    if (!item) return;
    s.carry = item;
    this.farmAct(a);
    if (s.carry === item) load.splice(from, 0, item);
    else if (s.carry && !this.isBarrow(s.carry)) load.push(s.carry);
    s.carry = barrow;
    this.save();
  }

  private farmAct(a: Inter) {
    if (this.butcherAct(a)) return;
    if (this.duckAct(a)) return;
    const act = a.isle!;
    const f = this.f;
    const fd = this.fd;
    const H = this.ft.hints;
    const s = this.s;
    switch (act.op) {
      case 'fruit': {
        // The ripe fruit the furthest out comes off first.
        const i = act.i!;
        const [x, y] = fd.orchard[i];
        const fruit = (f.fruit ??= fd.orchard.map(() => FRUIT_SPOTS.length));
        const n = fruit[i] ?? 0;
        if (n <= 0) return;
        fruit[i] = n - 1;
        const art = ORCHARD[i % ORCHARD.length];
        const [dx, dy] = FRUIT_SPOTS[n - 1];
        this.face(x, y);
        this.poked.set(`orchard:${i}`, { t0: this.time, how: 'shake' });
        play('leaves', { vol: 0.7 });
        if (this.holding() === 'barrow') this.intoBarrow({ kind: 'thing', art, tag: tagOf(`fruit-${art}`) }, { x: x + dx * TREE_H, y: y - dy * TREE_H });
        else this.take(`fruit-${art}`, art, x + dx * TREE_H, y - dy * TREE_H);
        this.save();
        return;
      }
      case 'nosale': {
        // Wheat to the mill, flour to Anna; anything else is not for the market.
        this.face(fd.stall[0], fd.stall[1]);
        this.poked.set('stall', { t0: this.time, how: 'shake' });
        const id = (this.holding() ?? '').replace(/^(can|packet|scrap)-.*/, '$1');
        return this.hint(H[`nosale-${id}`] ?? H.nosale ?? '');
      }
      case 'full': {
        // Something you need free hands for: say what you hold, and what to do with it.
        const c = s.carry;
        const art = c?.kind === 'thing' ? c.art : '';
        // What you hold, by name: food has its market name; anything else its own (the can, a bag of seeds, ...).
        const id = (this.holding() ?? '').replace(/^(can|packet|scrap|poison)-.*/, '$1');
        const name = this.ft.market.names[art]?.[0] ?? H[`hold-${id}`];
        this.hopAt = this.time;
        return this.hint(this.handsFull(name ? fmt(H.handsFull ?? '', { thing: name }) : undefined));
      }
      case 'drive': {
        if (s.carry && this.holding() === null) return this.hint(this.handsFull());
        this.driving = true;
        this.p.x = f.tractor[0];
        this.p.y = f.tractor[1];
        this.p.facing = 'side';
        this.hopAt = this.time;
        // The key turns, the engine starts.
        play('click');
        play('vroom', { at: 0.12 });
        if (this.task() === 'plough') this.note(H.plough ?? '');
        return;
      }
      case 'putback': {
        // Back where it came from: a bag onto its shelf, the can by the barrel, flour into the mill.
        const what = this.holding();
        if (what === 'flour') this.f.flour += 1;
        const sound = s.carry ? this.carrySound(s.carry) : 'flip';
        if (what?.startsWith('can-') && s.carry) {
          // The can is not gone: it stands by the barrel again, with what water is left in it.
          const item = s.carry;
          const [cx, cy] = this.canSpot();
          s.carry = null;
          this.layDown(item, cx, cy);
          play(sound, { vol: 0.6, rate: 0.85 });
          this.save();
          return;
        }
        this.give('putback', a.x, a.y - 20, () => play(sound, { vol: 0.6, rate: 0.85 }));
        void what;
        return;
      }
      case 'park':
        return this.park();
      case 'egg': {
        const [x, y] = f.eggs[act.i!];
        f.eggs.splice(act.i!, 1);
        this.take('egg', 'ei-los', x, y - 8);
        return;
      }
      case 'shoo': {
        const k = this.birds[act.i!];
        if (k) k.flee = this.time;
        play('flap');
        this.note(H.shoo ?? '');
        return;
      }
      case 'packet': {
        const crop = act.id!;
        const [x, y] = this.packetAt(fd.crops.indexOf(crop));
        s.carry = null; // a bag you held goes back on the cart (anything else must be put down first)
        this.seedLeft = SEEDS;
        this.take(`packet-${crop}`, `zaad-${crop}`, x, y - BAG_H / 2);
        this.note(fmt(H.packet ?? '', { crop: this.ft.crops[crop] }));
        return;
      }
      case 'hard': {
        const [x, y] = fd.beds[act.i!];
        this.face(x, y);
        // The earth is as hard as stone.
        play('thud', { vol: 0.6 });
        this.burst(x, y - 6, 6, '#c2a77a');
        this.hint(this.ft.hints.hardAgain ?? '');
        return;
      }
      case 'sow': {
        const crop = this.holding()!.slice('packet-'.length);
        const b = f.beds[act.i!];
        const [x, y] = fd.beds[act.i!];
        this.face(x, y);
        // One bag is enough for a few beds: you keep it until it is empty.
        const left = this.seedLeftNow() - 1;
        const bag = s.carry!;
        s.carry = null;
        Object.assign(b, { crop, grow: 0, bugs: false, counted: false, eaten: 0, bare: 0 });
        // Shake the bag: the seeds fly out to the spots (see drawSowing).
        this.sowing = { bed: act.i!, t0: this.time, landed: 0 };
        this.act('shake', SOW, { kind: 'thing', art: `zaad-${crop}`, tag: '' }, () => {
          this.sowing = null;
          this.seedLeft = left;
          const more = left > 0 && f.beds.some((o) => o.soil > 0 && !o.crop);
          if (more) s.carry = bag;
          play('good');
          this.note((more ? H.sownMore : H.sown) ?? '');
        });
        this.save();
        return;
      }
      case 'tobarrow': {
        const lying = this.barrowLying();
        const item = s.carry;
        if (!lying || !this.barrowFits(item)) return;
        this.face(lying.x, lying.y);
        this.give('barrow', lying.x, lying.y - 40, () => {
          this.barrowLoad().push(item!);
          play('thud', { vol: 0.5 });
          this.save();
        });
        return;
      }
      case 'tipout':
        return this.tipOut();
      case 'unload': {
        // Everything for sale into the crate of its kind, one after another; each counts as if carried there.
        // What has no room in its crate stays in the wheelbarrow.
        this.face(fd.stall[0], fd.stall[1]);
        const load = this.barrowLoad();
        const forSale = load.filter((c) => this.sellableId(this.idOf(c)));
        const added: Record<string, number> = {};
        const sold = forSale.filter((c) => {
          if (c.kind !== 'thing') return true;
          const art = c.art === 'ei-los' ? 'ei' : c.art;
          if ((f.stock[art] ?? 0) + (added[art] ?? 0) >= CRATE_MAX) return false;
          added[art] = (added[art] ?? 0) + (c.n ?? 1);
          return true;
        });
        const kept = forSale.find((c) => !sold.includes(c));
        if (kept?.kind === 'thing') this.stallFull(kept.art);
        if (!sold.length) return;
        f.barrow = load.filter((c) => !sold.includes(c));
        const from = this.barrowAt() ?? { x: this.p.x, y: this.p.y };
        let counted = false;
        sold.forEach((c, n) => {
          if (c.kind !== 'thing') return;
          const art = c.art === 'ei-los' ? 'ei' : c.art;
          const kinds = this.stallKinds();
          const k = kinds.findIndex(([a]) => a === art);
          const [x, y] = this.crateAt(CRATE_ORDER[(k >= 0 ? k : kinds.length) % CRATE_ORDER.length]);
          f.stock[art] = (f.stock[art] ?? 0) + (c.n ?? 1);
          this.flights.push({ t0: this.time + n * 0.25, dur: 0.45, from: { x: from.x, y: from.y - 40 }, to: () => ({ x, y: y - 10 }), item: c as Held, scale: 0.8 });
          play('thud', { vol: 0.6, at: n * 0.25 + 0.45 });
          const id = this.idOf(c);
          if ((id.startsWith('crop-') || id.startsWith('fruit-')) && this.count('harvest', x, y - 70)) counted = true;
          else this.earn(1, x, y - 70);
        });
        if (!counted) play('good', { at: sold.length * 0.25 + 0.4 });
        this.save();
        return;
      }
      case 'empty': {
        const [x, y] = fd.beds[act.i!];
        this.face(x, y);
        play('tap');
        this.note(H.replant ?? '');
        return;
      }
      case 'needbucket': {
        this.face(fd.heap[0], fd.heap[1]);
        return this.hint(H.needBucket ?? '');
      }
      case 'needcan': {
        const [x, y] = fd.barrels[act.i!];
        this.face(x, y);
        return this.hint(H.needCan ?? '');
      }
      case 'fill': {
        const [x, y] = fd.barrels[act.i!];
        const item = { kind: 'thing' as const, art: 'watering-can', tag: tagOf(`can-${CAN}`) };
        s.carry = item; // the can you brought, full now
        this.face(x, y);
        this.act('dip', 0.7, item, () => play('good'));
        this.burst(x, y - 40, 10, '#3aa0e6');
        return;
      }
      case 'water': {
        const b = f.beds[act.i!];
        const [x, y] = fd.beds[act.i!];
        const left = Number(this.holding()!.split('-')[1]) - 1;
        const item = s.carry!;
        this.face(x, y);
        s.carry = null;
        // The water lands a little in front of you, somewhere on the bed.
        const ahead = this.facingStep();
        const tx = Math.max(x - BED.w / 2 + 14, Math.min(x + BED.w / 2 - 14, this.p.x + ahead[0] * 84));
        const ty = Math.max(y - BED.h / 2 + 10, Math.min(y + BED.h / 2 - 6, this.p.y + ahead[1] * 60));
        this.pour = { bed: act.i!, t0: this.time, from: b.water };
        this.stream = { t0: this.time, tx, ty, dur: POUR };
        this.act('pour', POUR, item, () => {
          b.water = 1;
          this.pour = null;
          this.stream = null;
          this.perked.set(act.i!, this.time);
          s.carry = { kind: 'thing', art: 'watering-can', tag: tagOf(`can-${left}`) };
          if (left === 0 && f.beds.some((o) => o.crop && o.grow < 1 && !o.counted)) this.note(H.canEmpty ?? '');
          if (!b.counted && b.crop) {
            b.counted = true;
            if (this.count('sow', x, y - 40)) return;
          }
          play('good');
          this.save();
        });
        return;
      }
      case 'scrap': {
        const sc = fd.scraps[act.i!];
        this.take(`scrap-${act.i}`, sc.art, sc.at[0], sc.at[1] - 20);
        const say = H[`scrap-${sc.art}`];
        if (say) this.note(say);
        return;
      }
      case 'heap': {
        const [x, y] = fd.heap;
        const k = Number(this.holding()?.slice(6));
        this.give('heap', x, y - 50, () => {
          f.scraps = (f.scraps ?? 0) | (1 << k);
          f.heap += 1;
          play('squish');
          play('good', { at: 0.15 });
          this.earn(1, x, y - 90);
          this.poked.set('heap', { t0: this.time, how: 'bounce' });
          if (f.heap >= LOADS) this.note(H.full ?? '');
          this.save();
        });
        return;
      }
      case 'turn': {
        const [x, y] = fd.heap;
        f.heap += 1;
        this.face(x, y);
        this.act('dig', 0.42, { kind: 'tool', art: 'shovel' });
        this.poked.set('heap', { t0: this.time, how: 'shake' });
        if (f.heap >= LOADS + TURNS) {
          play('good', { at: 0.2 });
          this.say('bo', this.ft.lines.compostReady ?? []);
        }
        this.save();
        return;
      }
      case 'scoop': {
        const [x, y] = fd.heap;
        const empty = s.carry!;
        const item = { kind: 'thing' as const, art: 'compost', tag: tagOf('compost') };
        this.face(x, y);
        // Clumps of compost fly from the heap into the bucket (see drawFilling); then it is full.
        s.carry = null;
        this.filling = { t0: this.time };
        this.act('dip', FILL, empty, () => {
          this.filling = null;
          s.carry = item;
          this.scoopLeft = SCOOP;
          play('good');
        });
        return;
      }
      case 'spread': {
        const b = f.beds[act.i!];
        const [x, y] = fd.beds[act.i!];
        // One shovel is enough for a few beds: you keep it until it is empty.
        const left = this.scoopLeftNow() - 1;
        const item = s.carry!;
        this.face(x, y);
        s.carry = null;
        // It pours out onto the bed the way water does from the can (see drawStream), in brown.
        const ahead = this.facingStep();
        const tx = Math.max(x - BED.w / 2 + 14, Math.min(x + BED.w / 2 - 14, this.p.x + ahead[0] * 84));
        const ty = Math.max(y - BED.h / 2 + 10, Math.min(y + BED.h / 2 - 6, this.p.y + ahead[1] * 60));
        this.stream = { t0: this.time, tx, ty, dur: POUR, look: COMPOST_STREAM };
        this.act('pour', POUR, item, () => {
          this.stream = null;
          b.soil = 2;
          this.burst(x, y - 6, 12, '#3b2a1a');
          this.scoopLeft = left;
          s.carry = left > 0 ? item : { kind: 'thing', art: BUCKET, tag: tagOf('bucket') };
          if (!this.count('compost', x, y - 40)) {
            play('good');
            this.save();
          }
        });
        return;
      }
      case 'ladybugs': {
        // Open the hotel: you get an empty jar, and the ladybugs scatter. Now catch them!
        const [x, y] = fd.bugs;
        if (this.holding() !== 'jar') this.take('jar', 'pot-leeg', x, y - 40);
        this.face(x, y);
        this.loose = Array.from({ length: LADYBUGS }, (_, k) => {
          // Half run off to the left, half to the right, along the grass.
          const a = (k % 2 ? Math.PI : 0) + (Math.random() - 0.5) * 0.9;
          return { x: x + Math.cos(a) * 50, y: y + 10 + Math.sin(a) * 20, dir: a, vx: Math.cos(a) || 1, side: k % 4 < 2 ? 1 : -1, hop: this.time + Math.random() * 0.3, caught: false };
        });
        play('pop', { at: 0.1 });
        play('flutter', { at: 0.2 });
        this.burst(x, y - 40, 14, '#e8473b');
        this.note(H.chase ?? '');
        return;
      }
      case 'poison': {
        play('hmm');
        this.face(fd.poisons[0].at[0], fd.poisons[0].at[1]);
        this.say('bo', this.ft.lines.poison ?? []);
        return;
      }
      case 'takepoison': {
        const p = fd.poisons[act.i!];
        this.take(`poison-${act.i}`, p.art, p.at[0], p.at[1] - 20);
        return;
      }
      case 'chemo': {
        const [x, y] = fd.chemo;
        this.face(x, y);
        this.poked.set('chemo', { t0: this.time, how: 'shake' });
        const k = Number(this.holding()!.slice(7));
        this.give('chemo', x, y - 30, () => {
          f.chem = (f.chem ?? 0) | (1 << k);
          play('clunk', { vol: 0.7 });
          // Each poison tells what it does to nature, as it goes in.
          this.note(H[`chem-${k}`] ?? '');
          if (!this.count('pests', x, y - 60)) this.save();
        });
        return;
      }
      case 'free': {
        const b = f.beds[act.i!];
        const [x, y] = fd.beds[act.i!];
        // A few ladybugs per bed: the jar goes with you until it is empty.
        const left = Math.max(0, this.jarLeftNow() - PER_BED);
        const item = s.carry!;
        this.face(x, y);
        s.carry = null;
        // The bed is saved at once; what you see is the ladybugs at work (drawHunt), and it counts when they are done.
        b.bugs = false;
        this.jarLeft = left;
        this.save();
        this.act('shake', 0.5, item, () => {
          if (left > 0) s.carry = item;
        });
        const hands = this.hands();
        this.hunts.push({ bed: act.i!, t0: this.time + 0.3, from: { x: hands.x, y: hands.y }, eaten: 0 });
        return;
      }
      case 'pick': {
        const b = f.beds[act.i!];
        const [x, y] = fd.beds[act.i!];
        const crop = CROPS[b.crop!];
        // A bed has three plants: you pick all of them, less the spots a bird ate the seeds of. Wheat is one sheaf.
        const plants = crop.item === 'schoof' ? 1 : 3 - [1, 2, 4].filter((bit) => (b.eaten ?? 0) & bit).length;
        // The crop used up the food in the compost: the bed is ploughed earth again, and wants new compost.
        Object.assign(b, { soil: Math.min(b.soil, 1), crop: null, grow: 0, bugs: false, counted: false, eaten: 0 });
        if (this.holding() === 'barrow') this.intoBarrow({ kind: 'thing', art: crop.item, tag: tagOf(`crop-${crop.item}`), ...(plants > 1 && { n: plants }) }, { x, y: y - 20 });
        else this.take(`crop-${crop.item}`, crop.item, x, y - 20, plants);
        this.burst(x, y - 10, 8, '#8a5a34');
        if (crop.item === 'schoof') this.note(H.wheat ?? '');
        // The first empty bed: you may sow something new in it, whatever you like.
        // An emptied bed tells what it needs when you come back and tap it (see the 'empty' button), not now:
        // now your hands are full with the crop for the stall.
        this.save();
        return;
      }
      case 'mill': {
        const [x, y] = fd.mill;
        this.give('mill', x + 30, y - 30, () => {
          this.grinding = this.time;
          // The sails catch the wind and the stones start to turn.
          play('whoosh');
          play('creak', { at: 0.25, dur: 0.6, vol: 0.7 });
          this.note(H.grinding ?? '');
          this.count('harvest', x, y - 200);
        });
        return;
      }
      case 'flour': {
        const [x, y] = this.flourSpot();
        f.flour -= 1;
        this.take('flour', 'meel', x, y - 20);
        this.note(H.flour ?? '');
        return;
      }
      case 'bake': {
        const [x, y] = this.anna();
        const anna = this.def.npcs.find((n) => n.id === 'anna');
        if (this.annaTrip) return;
        this.face(x, y);
        this.give('kitchen', x, y - 40, () => {
          play('thud', { vol: 0.6 });
          if (!anna) {
            this.baking = this.time;
            this.note(H.baking ?? '');
            return;
          }
          // She takes the flour into her kitchen, bakes the bread there, and comes out with it.
          this.annaTrip = startTrip({
            who: anna, home: [anna.x, anna.y], door: this.kitchenDoor(), carryIn: 'meel', carryOut: 'brood', wait: BAKE_SECS,
            onInside: () => {
              this.sfx('door', ...this.kitchenDoor(), 800);
              this.note(H.baking ?? '');
            },
            onHome: () => {
              f.bread += 1;
              play('good');
              this.burst(anna.x - 16, anna.y - 40, 10, '#ffd23f');
              this.save();
            },
          });
        });
        return;
      }
      case 'bread': {
        const [x, y] = this.anna();
        this.face(x, y);
        f.bread -= 1;
        this.take('bread', 'brood', x - 16, y - 34);
        return;
      }
      case 'stallfull': {
        this.face(fd.stall[0], fd.stall[1]);
        return this.stallFull(act.id ?? '');
      }
      case 'crate': {
        // A crate of meat from the slaughterhouse: every piece goes into the stall.
        if (this.holding() === 'meat' && f.meat) {
          const cuts = MEAT[f.meat];
          this.face(fd.stall[0], fd.stall[1]);
          this.give('crate', fd.stall[0], fd.stall[1] - 40, () => {
            for (const cut of cuts) f.stock[cut] = (f.stock[cut] ?? 0) + 1;
            f.meat = null;
            play('thud', { vol: 0.6 });
            this.poked.set('stall', { t0: this.time, how: 'bounce' });
            this.save();
          });
          return;
        }
        // Into the stall: in the crate of its kind, or the next empty one.
        // A loose egg from the coop floor ('ei-los') is just an egg on the stall and in its stock.
        const held = s.carry?.kind === 'thing' ? s.carry.art : '';
        const many = s.carry?.kind === 'thing' ? s.carry.n ?? 1 : 1;
        const art = held === 'ei-los' ? 'ei' : held;
        const hold = this.holding();
        this.face(fd.stall[0], fd.stall[1]);
        const kinds = this.stallKinds();
        const k = kinds.findIndex(([a]) => a === art);
        const [x, y] = this.crateAt(CRATE_ORDER[(k >= 0 ? k : kinds.length) % CRATE_ORDER.length]);
        this.give('crate', x, y - 10, () => {
          f.stock[art] = (f.stock[art] ?? 0) + many;
          play('thud', { vol: 0.6 });
          if ((hold?.startsWith('crop-') || hold?.startsWith('fruit-')) && this.count('harvest', x, y - 70)) return;
          play('good', { at: 0.15 });
          this.earn(1, x, y - 70);
          this.save();
        });
        return;
      }
      case 'milk': {
        // The cow stands still while you milk her; she has milk again a while later.
        const c = this.grazing[act.i ?? -1];
        if (!c || !this.milkable(c)) return;
        // She stands still while the milking screen is open (Melken.tsx).
        this.face(c.x, c.y);
        c.tx = c.x;
        c.ty = c.y;
        c.wait = 999;
        this.milking = c;
        play('tap');
        this.onPlace('melken');
        return;
      }
      case 'vat': {
        const [x, y] = this.dairyDoor();
        this.face(x, y);
        this.give('dairy', x, y - 60, () => {
          f.milk = Math.min(VAT, (f.milk ?? 0) + 1);
          play('pour', { dur: 0.7 });
          play('good', { at: 0.15 });
          this.earn(1, x, y - 120);
          this.poked.set('dairy', { t0: this.time, how: 'bounce' });
          // A little sum each time: how many litres are in the vat now?
          const facts = this.ft.lines.vat ?? [];
          const line = f.milk >= VAT ? H.vatFull ?? '' : facts[this.vatFact++ % Math.max(1, facts.length)] ?? '';
          this.note(fmt(line, { n: f.milk, l: f.milk * 10, of: VAT, left: (VAT - f.milk) * 10 }));
          this.save();
        });
        return;
      }
      case 'cheese': {
        const [x, y] = this.dairyDoor();
        this.face(x, y);
        const milk = f.milk ?? 0;
        if (milk < VAT) {
          play('hmm');
          this.poked.set('dairy', { t0: this.time, how: 'bounce' });
          this.note(fmt((milk ? H.moreMilk : H.noMilk) ?? '', { n: milk, of: VAT, left: VAT - milk }));
          return;
        }
        play('door');
        this.onPlace('kaas');
        return;
      }
      case 'call': {
        const [x, y] = this.stableDoor();
        const cow: Cow = { x, y: y + 10, tx: x, ty: y, wait: 0, flip: false, peck: 0, trail: [] };
        this.following.push(cow);
        this.call('koe', x, y);
        this.hopAt = this.time;
        this.note(this.following.length > 1 ? H.twoCows ?? '' : H.follow ?? '');
        return;
      }
      case 'serve': {
        const pressed = this.customers[a.isle?.i ?? -1];
        const c = pressed?.state === 'wait' ? pressed : this.customers.find((o) => o.state === 'wait');
        if (!c) return;
        if (!c.deal) c.deal = this.makeDeal(c);
        this.serving = c;
        this.face(c.x, c.y);
        play('tap');
        this.onPlace('market');
        return;
      }
    }
    super.isleAct(a);
  }

  // ---------- where to go ----------

  /** The farm jobs get the see-through hand too (engine.ts demo()). */
  protected override showsHow(): boolean {
    return true;
  }

  protected override target(): { x: number; y: number; h: number; wide?: boolean } | null {
    const task = this.task();
    // A wish on the order board comes first: you said you'd arrange it.
    const order = this.errand();
    // The kitchen: Anna takes you in (the farmhouse roof is often under the job card, so the arrow would sit at the edge).
    if (!task && !order && this.kitchenJob() && !this.s.carry) {
      const [x, y] = this.anna();
      return { x, y, h: 84 };
    }
    if ((!task && !order) || this.s.carry?.kind === 'seed') return super.target();
    const f = this.f;
    const fd = this.fd;
    const hold = this.holding();
    const at = (p: [number, number] | null | undefined, h: number) => (p ? { x: p[0], y: p[1], h } : null);
    const bed = (test: (b: Bed) => boolean, h = 50) => {
      const p = this.nearestOf(this.bedsWhere(test));
      return p && { x: p.x, y: p.y, h };
    };
    const npc = (id: string) => {
      const n = this.def.npcs.find((o) => o.id === id)!;
      return { x: n.x, y: n.y, h: 84 };
    };
    // Things you carry go somewhere first, whatever the job.
    // A bag of seeds and only hard beds left: the tractor has to plough first.
    if (hold?.startsWith('packet-')) return bed((b) => b.soil > 0 && !b.crop) ?? (f.beds.some((b) => b.soil === 0 && !b.crop) ? at(f.tractor, 96) : null);
    if (hold?.startsWith('can-')) {
      const thirsty = bed((b) => b.crop !== null && b.grow < 1 && !b.counted) ?? bed((b) => b.crop !== null && b.grow < 1 && b.water < 0.6);
      // An empty can: to the barrel first.
      if (thirsty) return hold === 'can-0' ? this.canGoal() : thirsty;
      // Nothing wants water: put the can back by the barrel, so your hands are free for the next bag of seeds.
      return f.beds.some((b) => b.soil > 0 && !b.crop) ? this.canGoal() : bed((b) => b.crop !== null && b.grow < 1);
    }
    if (hold?.startsWith('scrap-')) return at(fd.heap, 110);
    if (hold === 'compost') return bed((b) => b.soil === 1 && b.crop !== null) ?? bed((b) => b.soil === 1);
    if (hold?.startsWith('poison-')) return at(fd.chemo, 60);
    if (hold === 'barrow') {
      // Pushing the wheelbarrow: fill it with what is ripe, then to the stall.
      const ripe = this.barrowLoad().length < BARROW ? bed((b) => this.ripe(b), 70) : null;
      if (ripe) return ripe;
      if (this.barrowLoad().some((c) => this.sellableId(this.idOf(c)))) return at(fd.stall, STALL_H);
      // Nothing for sale in it (wheat, flour…): to where that thing goes, as if you carried it yourself.
      const other = this.barrowLoad()[0];
      if (other) {
        const barrow = this.s.carry;
        this.s.carry = other;
        const goal = this.target();
        this.s.carry = barrow;
        if (goal) return goal;
      }
    }
    // The empty bucket: to the heap while a bed still wants compost; after that you just put it down somewhere.
    if (hold === 'bucket' && f.heap >= LOADS + TURNS && f.beds.some((b) => b.soil === 1)) return at(fd.heap, 110);
    if (hold === 'ladybugs') return bed((b) => b.bugs, 60);
    if (hold === 'crop-schoof') return at([fd.mill[0] + 30, fd.mill[1]], 230);
    if (hold === 'flour') return at(this.anna(), 120);
    if (hold === 'milk') return at(this.dairyDoor(), 210);
    if (hold === 'cheese') return at(fd.stall, STALL_H);
    if (hold === 'egg' || hold === 'bread' || hold?.startsWith('crop-')) return at(fd.stall, STALL_H);
    if (hold === 'meat') return this.butcherTarget();
    if (hold?.startsWith('fruit-')) return at(fd.stall, STALL_H);
    // A wish you said you'd arrange goes first, even with a customer at the stall: they can wait a moment.
    if (order) return this.errandTarget(order);

    switch (task) {
      case 'plough':
        if (!f.key) return npc('bram');
        if (!this.driving) return at(f.tractor, 96);
        return bed((b) => b.soil === 0, 30);
      case 'sow': {
        // Sow a bag's worth of beds, then water them: that is one round with the bag and one with the can.
        const thirsty = this.bedsWhere((b) => b.crop !== null && !b.counted);
        if (thirsty.length >= SEEDS || (thirsty.length && !f.beds.some((b) => b.soil > 0 && !b.crop))) return this.canGoal();
        const [x, y] = fd.seeds;
        return { x, y, h: CART_H };
      }
      case 'compost':
        if (f.heap < LOADS) {
          // The nearest scrap not found yet: you look for them, the arrow helps.
          const left = this.nearestOf(fd.scraps.map((sc, k) => ({ x: sc.at[0], y: sc.at[1], k })).filter((p) => !this.scrapUsed(p.k)));
          return left && { x: left.x, y: left.y, h: 56 };
        }
        if (f.heap >= LOADS + TURNS && hold !== 'bucket') {
          // Ready: first the bucket (wherever you put it down), then the heap fills it.
          const bucket = this.bucketLying();
          if (bucket) return { x: bucket.x, y: bucket.y, h: 40 };
        }
        return at(fd.heap, 110);
      case 'pests': {
        // The arrow sticks with one ladybug until it is caught (picking the nearest every frame makes it jump about).
        let aim: (typeof this.loose)[number] | undefined = this.loose[this.aim];
        if (!aim || aim.caught) {
          aim = this.nearestOf(this.loose.filter((b) => !b.caught)) ?? undefined;
          this.aim = aim ? this.loose.indexOf(aim) : -1;
        }
        if (aim) return { x: aim.x, y: aim.y, h: 30 };
        if (this.aphidsGone()) {
          // Last: the poison by the field, one at a time, into the chemobox.
          const left = this.nearestOf(fd.poisons.map((p, k) => ({ x: p.at[0], y: p.at[1], k })).filter((p) => this.poisonHome(p.k)));
          return left ? { x: left.x, y: left.y, h: 50 } : null;
        }
        if (!f.beds.some((b) => b.bugs)) return null;
        return at(fd.bugs, 90);
      }
      case 'harvest': {
        if (f.flour > 0) return at(this.flourSpot(), 60);
        if (f.bread > 0) return at(this.anna(), 120);
        const ripe = bed((b) => this.ripe(b), 70);
        if (ripe) return ripe;
        const dry = bed((b) => b.crop !== null && b.water < 0.05);
        if (dry) return this.canGoal();
        if (!f.beds.some((b) => b.crop)) {
          const [x, y] = fd.seeds;
          return { x, y, h: CART_H };
        }
        // Everything is still growing: there is fruit to pick in the orchard meanwhile.
        const tree = this.nearestOf(fd.orchard.map(([x, y], i) => ({ x, y, i })).filter((p) => (f.fruit?.[p.i] ?? 0) > 0));
        return tree ? { x: tree.x, y: tree.y, h: TREE_H } : null;
      }
      case 'herd':
        if (!this.st.tools.includes(this.active())) return npc('bram');
        if (this.following.length) {
          const gate = fd.meadow.gate!;
          return dist(this.p.x, this.p.y, gate[0], gate[1]) < 80 || inPen(fd.meadow, this.p.x, this.p.y)
            ? { x: fd.meadow.x + fd.meadow.w / 2, y: fd.meadow.y + fd.meadow.h / 2, h: 60 }
            : { x: gate[0], y: gate[1], h: 70 };
        }
        return at(this.stableDoor(), 150);
      case 'cheese': {
        if ((f.milk ?? 0) >= VAT) return at(this.dairyDoor(), 210);
        const cow = this.nearestOf(this.grazing.filter((c) => this.milkable(c)));
        return cow && { x: cow.x, y: cow.y, h: 74 };
      }
      case 'ducks':
        return this.duckTarget();
      case 'butcher':
        return this.butcherTarget();
      case 'weigh': {
        const w = this.waag();
        return w && { x: w.x, y: w.y, h: w.h };
      }
      case 'market':
        return this.customers.some((c) => c.state === 'wait') ? at(fd.stall, 160) : null;
    }
    return null;
  }

  // ---------- a wish on the order board ----------

  /** The wish you are arranging now: the oldest one on the order board. It goes before the job at hand. */
  private errand(): Order | null {
    // The first wish that is not in the stall yet; when all of them are, the first one to sell.
    const list = this.orders();
    return list.find((o) => (this.f.stock[o.art] ?? 0) < o.n) ?? list[0] ?? null;
  }

  /** Which crop gives this (wheat for bread), or null when it does not grow in a bed. */
  private cropFor(art: string): string | null {
    if (art === 'brood') return 'tarwe';
    return Object.keys(CROPS).find((c) => CROPS[c].item === art && this.fd.crops.includes(c)) ?? null;
  }

  /** Where the arrow points for a wish: one step at a time, from seed bag to stall. */
  private errandTarget(o: Order): { x: number; y: number; h: number } | null {
    const f = this.f;
    const fd = this.fd;
    if ((f.stock[o.art] ?? 0) >= o.n) return { x: fd.stall[0], y: fd.stall[1], h: STALL_H };
    const near = (list: { x: number; y: number }[], h: number) => {
      const p = this.nearestOf(list);
      return p && { x: p.x, y: p.y, h };
    };
    if (o.art === 'ei') return near(f.eggs.map(([x, y]) => ({ x, y })), 40) ?? { x: fd.coop.x + fd.coop.w / 2, y: fd.coop.y + fd.coop.h / 2, h: 60 };
    if (ORCHARD.includes(o.art)) {
      const trees = fd.orchard.map(([x, y], i) => ({ x, y, i })).filter((t) => ORCHARD[t.i % ORCHARD.length] === o.art);
      return near(trees.filter((t) => (f.fruit?.[t.i] ?? 0) > 0), TREE_H) ?? near(trees, TREE_H);
    }
    if (o.art === 'brood') {
      if (f.bread > 0) {
        const [x, y] = this.anna();
        return { x, y, h: 120 };
      }
      if (f.flour > 0) { const [x, y] = this.flourSpot(); return { x, y, h: 60 }; }
    }
    const crop = this.cropFor(o.art);
    if (!crop) return null;
    // Ripe? Pick it. Dry? Get water. Growing? Wait by it. Nothing sown yet? The seed bag.
    const ripe = this.bedsWhere((b) => b.crop === crop && this.ripe(b));
    if (ripe.length) return near(ripe, 70);
    if (this.bedsWhere((b) => b.crop === crop && b.water < 0.05).length) return this.canGoal();
    const growing = this.bedsWhere((b) => b.crop === crop);
    if (growing.length) return near(growing, 50);
    const [x, y] = this.packetAt(fd.crops.indexOf(crop));
    return { x, y, h: BAG_H };
  }

  /** The job card while you arrange a wish: whose it is, how many lie in the stall, and the steps to get it. */
  private errandCard(o: Order): Pick<Hud, 'title' | 'jobKey' | 'count' | 'total' | 'steps'> {
    const E = this.ft.market.errand;
    const f = this.f;
    const hold = this.holding();
    const have = Math.min(o.n, f.stock[o.art] ?? 0);
    const full = have >= o.n;
    const thing = this.ft.market.names[o.art]?.[1] ?? o.art;
    const crop = this.cropFor(o.art);
    const vars = { thing, crop: crop ? this.ft.crops[crop] ?? thing : thing, name: o.name, n: have, of: o.n };
    const step = (text: string, done: boolean) => ({ text: fmt(text, vars), done: done || full });
    const bed = (test: (b: Bed) => boolean) => f.beds.some((b) => b.crop === crop && test(b));
    let steps: Hud['steps'];
    if (o.art === 'ei') steps = [step(E.egg, hold === 'egg')];
    else if (ORCHARD.includes(o.art)) steps = [step(E.fruit, hold === `fruit-${o.art}`)];
    else if (o.art === 'brood') {
      const bread = hold === 'bread' || f.bread > 0;
      const flour = bread || hold === 'flour' || f.flour > 0;
      steps = [step(E.wheat, flour || hold === 'crop-schoof'), step(E.mill, flour), step(E.bake, bread)];
    } else {
      const held = hold === `crop-${o.art}`;
      steps = [step(E.seed, held || hold === `packet-${crop}` || bed(() => true)), step(E.sow, held || bed((b) => b.water > 0.05)), step(E.pick, held)];
    }
    steps.push(step(E.stall, full));
    // The other wishes on the board, one line each, so you see what else is waiting.
    const others = this.orders().filter((x) => x !== o);
    for (const x of others) {
      const n = Math.min(x.n, f.stock[x.art] ?? 0);
      steps.push({ text: fmt(E.also, { n, of: x.n, name: x.name, thing: this.ft.market.names[x.art]?.[1] ?? x.art }), done: n >= x.n });
    }
    // Selling is the last step, once nothing more is to be arranged for this customer.
    if (!others.some((x) => x.seed === o.seed && (f.stock[x.art] ?? 0) < x.n)) steps.push({ text: fmt(E.sell, vars), done: false });
    return { title: fmt(E.title, vars), jobKey: `order:${o.seed}`, count: have, total: o.n, steps };
  }

  // ---------- the checklist ----------

  protected override job(): ReturnType<IsleEngine['job']> {
    const base = super.job();
    const order = this.errand();
    const task = this.task();
    if (order) return { ...base, ...this.errandCard(order), allDone: false };
    if (!task) return base;
    const text = this.jt(this.def.jobs[this.active()]).steps;
    const f = this.f;
    const hold = this.holding();
    const step = (k: number, done: boolean, vars: Record<string, string | number> = {}) => ({ text: fmt(text[k] ?? '', vars), done });
    let steps: Hud['steps'] = [];
    switch (task) {
      case 'plough':
        steps = [step(0, f.key), step(1, this.driving), step(2, false)];
        break;
      case 'sow': {
        const sown = hold?.startsWith('can-') || f.beds.some((b) => b.crop && !b.counted);
        steps = [step(0, !!hold?.startsWith('packet-') || !!sown), step(1, !!sown), step(2, !!hold?.startsWith('can-') && hold !== 'can-0'), step(3, false)];
        break;
      }
      case 'compost':
        steps = [step(0, f.heap >= LOADS, { n: Math.min(f.heap, LOADS), of: LOADS }), step(1, f.heap >= LOADS + TURNS), step(2, hold === 'compost'), step(3, false, { n: this.st.jobs[this.active()]?.[0] ?? 0, of: this.def.jobs[this.active()]?.kind === 'farm' ? (this.def.jobs[this.active()] as FarmJob).need : 0 })];
        break;
      case 'pests':
        steps = [
          step(0, hold === 'jar' || hold === 'ladybugs'),
          step(1, hold === 'ladybugs', { n: this.loose.filter((b) => b.caught).length + (hold === 'ladybugs' ? LADYBUGS : 0), of: LADYBUGS }),
          step(2, this.aphidsGone(), { n: Math.min(PEST_BEDS, this.st.jobs[this.active()]?.[0] ?? 0), of: PEST_BEDS }),
          step(3, false, { n: this.chemCount(), of: this.fd.poisons.length }),
        ];
        break;
      case 'harvest':
        steps = [step(0, !!hold?.startsWith('crop-')), step(1, false)];
        if (f.beds.some((b) => b.crop === 'tarwe') || hold === 'crop-schoof' || f.flour > 0) steps.push(step(2, false));
        break;
      case 'herd':
        steps = [step(0, this.st.tools.includes(this.active())), step(1, this.following.length > 0), step(2, false)];
        break;
      case 'cheese': {
        const milk = f.milk ?? 0;
        const made = this.st.jobs[this.active()]?.[0] ?? 0;
        steps = [step(0, hold === 'milk' || milk > 0), step(1, milk >= VAT, { n: milk, of: VAT }), step(2, false, { n: made, of: (this.def.jobs[this.active()] as FarmJob).need })];
        break;
      }
      case 'ducks':
        steps = this.duckSteps(step);
        break;
      case 'butcher':
        steps = this.butcherSteps(step);
        break;
      case 'weigh':
        steps = [step(0, false)];
        break;
      case 'market':
        steps = [step(0, false)];
        break;
    }
    return { ...base, steps };
  }

  // ---------- testing ----------

  override debugJob(to: number | 'points') {
    super.debugJob(to);
    if (to === 'points') return;
    const f = fresh(this.fd);
    const past = (task: FarmTask) => to > this.jobOf(task);
    const at = (task: FarmTask) => to >= this.jobOf(task);
    const crops = this.fd.crops;
    if (past('plough')) {
      f.key = true;
      f.beds.forEach((b) => (b.soil = 1));
    }
    if (past('sow')) f.beds.forEach((b, i) => Object.assign(b, { crop: crops[i % crops.length], grow: 0.3, water: 1, counted: true }));
    if (past('compost')) {
      f.heap = LOADS + TURNS;
      f.scraps = (1 << this.fd.scraps.length) - 1;
      f.beds.forEach((b) => (b.soil = 2));
    }
    if (past('pests')) {
      f.pests = true;
      f.chem = (1 << this.fd.poisons.length) - 1;
    }
    if (past('ducks')) f.ducks = { open: true, out: true, hunts: 1 };
    if (at('harvest')) f.beds.forEach((b) => b.crop && (b.grow = 1));
    if (past('harvest')) {
      f.beds.forEach((b) => Object.assign(b, { soil: 1, crop: null, grow: 0 }));
      f.stock = { carrot: 2, sla: 1, tomaat: 2, aardappel: 1, bonen: 1, brood: 1 };
    }
    if (past('herd')) f.cows = this.fd.cows;
    if (past('butcher')) {
      f.gone = { pig: 1, hen: 1, cow: 1 };
      f.cows = Math.min(f.cows, this.fd.cows - 1);
    }
    this.driving = false;
    this.following = [];
    this.birds = [];
    this.customers = [];
    this.serving = null;
    this.f = f;
    this.st.farm = f;
    this.placeCows();
    this.canHome();
    this.bucketHome();
    this.barrowHome();
    this.led = null;
    this.inside = null;
    if (this.ruudTrip) endTrip(this.ruudTrip);
    if (this.annaTrip) endTrip(this.annaTrip);
    this.ruudTrip = null;
    this.annaTrip = null;
    this.meatIn = false;
    this.fillPens();
    this.huntSoon = 0;
    this.huntWait = false;
    this.placeDucks();
    this.save();
  }

  // ---------- bumping into things ----------

  private fences(): { pen: Pen; posts: [number, number][] }[] {
    return [this.fd.meadow, this.fd.coop, this.fd.sty].map((pen) => {
      const posts: [number, number][] = [];
      const gate = pen.gate;
      const edge = (ax: number, ay: number, bx: number, by: number) => {
        const len = Math.hypot(bx - ax, by - ay);
        const n = Math.max(1, Math.round(len / 34));
        for (let k = 0; k < n; k++) {
          const x = ax + ((bx - ax) * k) / n;
          const y = ay + ((by - ay) * k) / n;
          if (gate && dist(x, y, gate[0], gate[1]) < 44) continue;
          posts.push([x, y]);
        }
      };
      const { x, y, w, h } = pen;
      edge(x, y, x + w, y);
      edge(x + w, y, x + w, y + h);
      edge(x + w, y + h, x, y + h);
      edge(x, y + h, x, y);
      return { pen, posts };
    });
  }

  protected override solids(): Circle[] {
    const list = super.solids();
    const fd = this.fd;
    for (const { posts } of this.fences()) for (const [x, y] of posts) list.push({ x, y, r: 16 });
    const [sx, sy] = fd.stable;
    list.push({ x: sx - 70 * ST, y: sy - 40 * ST, r: 50 * ST }, { x: sx + 70 * ST, y: sy - 40 * ST, r: 50 * ST });
    list.push({ x: fd.mill[0], y: fd.mill[1] - 30, r: 52 });
    list.push({ x: fd.heap[0], y: fd.heap[1] - 20, r: 36 });
    fd.barrels.forEach(([x, y]) => list.push({ x, y: y - 8, r: 18 }));
    list.push({ x: fd.seeds[0] - 55, y: fd.seeds[1] - 24, r: 46 }, { x: fd.seeds[0] + 40, y: fd.seeds[1] - 24, r: 46 });
    list.push({ x: fd.stall[0] - 50, y: fd.stall[1] - 20, r: 50 }, { x: fd.stall[0] + 50, y: fd.stall[1] - 20, r: 50 });
    const [cx, cy] = [fd.coop.x + 70, fd.coop.y + 60];
    list.push({ x: cx, y: cy - 10, r: 40 });
    fd.orchard.forEach(([x, y]) => list.push({ x, y: y - 6, r: 16 }));
    if (fd.ducks) list.push({ x: fd.ducks.house[0], y: fd.ducks.house[1] - 14, r: 30 });
    list.push({ x: fd.bugs[0], y: fd.bugs[1] - 6, r: 16 });
    this.harbourSolids(list);
    if (!this.driving) list.push({ x: this.f.tractor[0], y: this.f.tractor[1] - 10, r: 34 });
    this.butcherSolids(list);
    this.grazing.forEach((c) => list.push({ x: c.x, y: c.y - 6, r: 24 }));
    return list;
  }

  protected override blocked(): [number, number, number][] {
    const list = super.blocked();
    const fd = this.fd;
    fd.beds.forEach(([x, y]) => list.push([x, y, 80]));
    for (const pen of [fd.meadow, fd.coop, fd.sty]) list.push([pen.x + pen.w / 2, pen.y + pen.h / 2, Math.max(pen.w, pen.h) / 2 + 30]);
    list.push([fd.stable[0], fd.stable[1], 90 * ST]);
    for (const p of [fd.mill, fd.heap, fd.seeds, fd.stall, fd.harbour.stack, fd.harbour.crane, fd.bugs, ...fd.poisons.map((p) => p.at), fd.chemo, ...fd.barrels, ...fd.orchard]) list.push([p[0], p[1], 90]);
    this.butcherBlocked(list);
    return list;
  }

  /** Market day is over: the island feeds itself, and only what cannot grow here still comes in. */
  private marketFinished(): boolean {
    const k = this.jobOf('market');
    return k >= 0 && isDoneFarm(this.def.jobs[k] as FarmJob, this.st.jobs[k]);
  }

  /** Things to poke at on the farm. */
  protected override scenery(pokeAny: (p: Poke, range?: number) => void, at: { x: number; y: number } = this.p) {
    // Where something can be done right now (call a cow at the stable, pick fruit from a tree, ...) there is
    // no 'look' button as well: one thing to press at a time.
    const doing: { x: number; y: number }[] = [];
    this.offers((kind, x, y) => kind === 'isle' && doing.push({ x, y }), at);
    const poke = (p: Poke, range?: number) => {
      if (!p.open && doing.some((d) => dist(d.x, d.y, p.x, p.y) < Math.max(60, p.tall * 0.6))) return;
      pokeAny(p, range);
    };
    super.scenery(poke);
    const fd = this.fd;
    const look = (key: string, x: number, y: number, tall: number, art: string, range = 60, how: Poke['how'] = 'bounce') =>
      poke({ key, x, y, tall, art, say: art, verb: 'look', how, colour: '#ffffff' }, range);
    look('mill', fd.mill[0], fd.mill[1], 260, 'molen', 90);
    look('stable', fd.stable[0], fd.stable[1], STABLE_H, this.cowsInside() > 0 ? 'stal-vol' : 'stal', 110 * ST);
    // The heap opens a screen of its own: you dive in, sort what may go in and feed the worms (Compost.tsx).
    // Not while you make compost yourself, nor with the bucket in your hands, nor while a bed still wants
    // compost: then the heap is for bringing, turning and scooping only.
    const hold = this.holding();
    const scooping = hold === 'bucket' || hold === 'compost' || (this.reachedTask('compost') && this.f.heap >= LOADS + TURNS && this.f.beds.some((b) => b.soil === 1));
    if (this.task() !== 'compost' && !scooping) poke({ key: 'heap', x: fd.heap[0], y: fd.heap[1], tall: 100, art: 'composthoop', verb: 'dive', how: 'bounce', colour: '#8a5a33', open: 'compost' }, 70);
    // The insect hotel opens up too: you peek inside and meet who lives there (BeeHotel.tsx).
    // Not while the ladybugs are needed on the beds: then pressing it takes the jar.
    const aphids = this.reachedTask('pests') && this.f.beds.some((b) => b.bugs);
    if (!aphids && this.holding() !== 'ladybugs' && this.holding() !== 'jar') poke({ key: 'hotel', x: fd.bugs[0], y: fd.bugs[1], tall: 86, art: 'bijenhotel', verb: 'peek', how: 'bounce', colour: '#e8b04a', open: 'hotel' }, 60);
    // The poison on the shelf: you can always look at it (pressing it while there are aphids is the job's own button).
    if (this.reachedTask('pests')) fd.poisons.forEach((p, k) => this.poisonHome(k) && look(`poison:${k}`, p.at[0], p.at[1], 44, p.art, 40));
    if (this.reachedTask('pests')) look('chemo', fd.chemo[0], fd.chemo[1], 52, 'chemobox', 50);
    look('coop', fd.coop.x + 70, fd.coop.y + 60, 110, 'kippenhok', 70);
    poke({ key: 'stall', x: fd.stall[0], y: fd.stall[1], tall: STALL_H, art: 'marktkraam-kisten', say: 'marktkraam', verb: 'look', how: 'bounce', colour: '#ffffff' }, 90);
    fd.orchard.forEach(([x, y], i) => poke({ key: `orchard:${i}`, x, y, tall: 140, art: 'tree', say: 'tree', verb: 'shake', how: 'shake', colour: '#5cc46a' }, 50));
    this.harbourPokes(poke, look);
    if (!this.driving && !this.f.key) look('tractor', this.f.tractor[0], this.f.tractor[1], 92, 'trekker', 60);
    if (this.cowsInside() > 0) look('soja', fd.stable[0] + 150 * ST, fd.stable[1] + 30, 70, 'soja', 50);
    this.butcherPokes(look);
  }

  // ---------- drawing ----------

  protected override drawFlat(inView: (x: number, y: number, pad?: number) => boolean, pulse: number) {
    super.drawFlat(inView, pulse);
    const ctx = this.ctx;
    const fd = this.fd;
    const task = this.task();
    const hold = this.holding();
    this.drawQuay(inView);
    this.drawField(inView);
    this.f.beds.forEach((b, i) => {
      const [x, y] = fd.beds[i];
      if (!inView(x, y, 100)) return;
      // Hard and cracked, ploughed (dark, with furrows), or rich with compost (darker still). Wet earth shines.
      const base = b.soil === 0 ? '#c2a77a' : b.soil === 1 ? '#8a5f3c' : '#5e3f27';
      ctx.save();
      ctx.fillStyle = mix(base, '#3e2a1a', b.soil > 0 ? b.water * 0.35 : 0);
      ctx.strokeStyle = b.soil === 0 ? '#a88d62' : '#4a3220';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(x - BED.w / 2, y - BED.h / 2, BED.w, BED.h, 18);
      ctx.fill();
      ctx.stroke();
      ctx.clip();
      if (b.soil === 0) {
        // Cracks in the dry ground.
        ctx.strokeStyle = 'rgba(120,90,50,.55)';
        ctx.lineWidth = 2;
        for (let k = 0; k < 4; k++) {
          const cx = x - 40 + k * 27 + ((i * 13) % 9);
          ctx.beginPath();
          ctx.moveTo(cx, y - 24);
          ctx.lineTo(cx + 7, y - 6);
          ctx.lineTo(cx - 4, y + 8);
          ctx.lineTo(cx + 5, y + 24);
          ctx.stroke();
        }
      } else {
        // Furrows along the bed.
        ctx.strokeStyle = 'rgba(40,25,12,.35)';
        ctx.lineWidth = 3;
        for (const dy of [-18, 0, 18]) {
          ctx.beginPath();
          ctx.moveTo(x - BED.w / 2 + 8, y + dy);
          ctx.lineTo(x + BED.w / 2 - 8, y + dy);
          ctx.stroke();
        }
        if (b.water > 0.3) {
          ctx.fillStyle = `rgba(160,210,255,${(b.water - 0.3) * 0.25})`;
          ctx.fillRect(x - BED.w / 2, y - BED.h / 2, BED.w, BED.h);
        }
      }
      ctx.restore();
      // Rings on the beds you can do something with now.
      const glow =
        ((task === 'plough' || this.driving) && b.soil === 0) ||
        (hold?.startsWith('packet-') && b.soil > 0 && !b.crop) ||
        (hold === 'compost' && b.soil === 1) ||
        (hold?.startsWith('can-') && b.crop && b.grow < 1);
      if (glow) {
        ctx.strokeStyle = `rgba(255,255,255,${0.45 + pulse * 0.4})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(x - BED.w / 2 - 6 - pulse * 3, y - BED.h / 2 - 6 - pulse * 2, BED.w + 12 + pulse * 6, BED.h + 12 + pulse * 4, 22);
        ctx.stroke();
      }
    });
    // Mud in the sty, water in the meadow trough.
    void INK;
  }

  /** The whole field: one big plot of earth with a wooden edge, so you see at once where the farmland is. */
  private drawField(inView: (x: number, y: number, pad?: number) => boolean) {
    const ctx = this.ctx;
    const xs = this.fd.beds.map(([x]) => x);
    const ys = this.fd.beds.map(([, y]) => y);
    const x0 = Math.min(...xs) - BED.w / 2 - 34;
    const x1 = Math.max(...xs) + BED.w / 2 + 34;
    const y0 = Math.min(...ys) - BED.h / 2 - 34;
    const y1 = Math.max(...ys) + BED.h / 2 + 30;
    if (!inView((x0 + x1) / 2, (y0 + y1) / 2, Math.max(x1 - x0, y1 - y0))) return;
    const h = Math.min(1, this.shown / 100);
    ctx.save();
    // The earth between the beds: dusty when the island is dry, darker and richer once it is healthy.
    ctx.fillStyle = mix('#b48c5c', '#9a6e44', h);
    ctx.strokeStyle = '#6e4a2a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(x0, y0, x1 - x0, y1 - y0, 30);
    ctx.fill();
    ctx.stroke();
    // A low wooden edge: planks along the top and the sides, with posts at the corners.
    ctx.strokeStyle = '#8a5a34';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.roundRect(x0 + 6, y0 + 6, x1 - x0 - 12, y1 - y0 - 12, 26);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,230,180,.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x0 + 6, y0 + 4, x1 - x0 - 12, y1 - y0 - 12, 26);
    ctx.stroke();
    ctx.restore();
  }

  /** The plough behind the tractor: a frame with three curved blades in the earth. */
  private drawPlough(x: number, gy: number, flip: boolean) {
    const ctx = this.ctx;
    const d = flip ? 1 : -1;
    ctx.save();
    ctx.translate(x, gy);
    ctx.strokeStyle = INK;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // The bar from the back of the tractor.
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(d * 38, -22);
    ctx.lineTo(d * 62, -14);
    ctx.lineTo(d * 98, -14);
    ctx.stroke();
    ctx.strokeStyle = '#8f99a6';
    ctx.lineWidth = 4;
    ctx.stroke();
    for (const k of [0, 1, 2]) {
      const bx = d * (66 + k * 15);
      ctx.fillStyle = '#c2cad4';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(bx, -14);
      ctx.quadraticCurveTo(bx + d * 10, -6, bx + d * 4, 2);
      ctx.lineTo(bx - d * 6, 0);
      ctx.quadraticCurveTo(bx - d * 2, -8, bx, -14);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  /** With something that fits in your hands, the lying wheelbarrow only offers to take it in (not "pick up"). */
  protected override everything(offer: Offer, at: { x: number; y: number }) {
    const dropIn = this.s.carry?.kind === 'thing' && this.barrowFits(this.s.carry);
    super.everything((kind, x, y, range, extra) => {
      if (dropIn && kind === 'grab' && this.isBarrow(this.s.dropped?.[extra?.i ?? -1]?.carry)) return;
      offer(kind, x, y, range, extra);
    }, at);
  }

  /** The wheelbarrow is too heavy to throw: you take hold of its handles where it stands (no turn in the air). */
  override pickUp(item: Carry, x: number, y: number) {
    if (!this.isBarrow(item)) return super.pickUp(item, x, y);
    this.s.carry = item;
    play(this.carrySound(item));
    this.hopAt = this.time;
  }

  /** And you let go of it where you stand. */
  override putDown(key: string, x: number, y: number, done: () => void) {
    if (!this.isBarrow(this.s.carry)) return super.putDown(key, x, y, done);
    this.s.carry = null;
    this.hopAt = this.time;
    done();
  }

  protected override heldSize(item: Held): number {
    return this.isBarrow(item) ? 56 : super.heldSize(item);
  }

  protected override drawItem(item: Held, x: number, y: number, size = 1, flip = this.heldFlip(item)) {
    // The wheelbarrow is not carried but pushed: in your hands it stands on the ground in front of you (as on Waterland).
    if (this.isBarrow(item) && x === 0 && y === 0 && this.s.carry === item) {
      const v = barrowView(this.p.facing, this.p.moving, this.time);
      // The load sits in the tray, behind its front rim; seen from behind you look into the tray, over it.
      const over = this.p.facing === 'up';
      if (v.side) this.drawBarrowLoad(v.x, v.y, v.h);
      else if (!over) this.drawBarrowLoad(v.x, v.y - v.h * 0.4, v.h * 0.9, false, true);
      this.sprite(v.art('kruiwagen'), v.x, v.y, v.h, { shadow: false });
      if (over) this.drawBarrowLoad(v.x, v.y - v.h * 0.1, v.h * 0.9, false, true);
      return;
    }
    // The crate from the slaughterhouse, with the meat in it.
    if (item.kind === 'thing' && item.tag === tagOf('meat') && this.f.meat) {
      const h = SIZE.heldBig * 1.1 * size;
      return this.drawCrate(this.f.meat, x, y + h / 2, h, false);
    }
    // An egg fits in one hand: as big as a held fruit, not as a crate.
    if (item.kind === 'thing' && item.art === 'ei-los') {
      const h = SIZE.heldFood * size;
      return this.sprite(item.art, x, y + h / 2, h, { shadow: false, flip });
    }
    const jar = item.kind === 'thing' && (item.art === 'pot-leeg' || item.art === 'lieveheersbeestjes');
    if (!jar) return super.drawItem(item, x, y, size, flip);
    // The jar is small enough to hold in both hands (the pictures are wide, at full size it hides you).
    const h = SIZE.heldBig * JAR * size;
    this.sprite(item.art, x, y + h / 2, h, { shadow: false });
    if (item.art !== 'pot-leeg') return;
    // It fills up: every ladybug you caught sits inside once it has flown in.
    const t = this.time;
    const n = this.loose.filter((b) => b.caught && t - (b.got ?? 0) > 0.38).length;
    // The jar stands from y - h/2 to y + h/2; a ladybug's y is where it sits.
    JAR_SPOTS.slice(0, n).forEach(([dx, dy], k) =>
      this.sprite('g-ladybug', x + dx * h, y - h / 2 + dy * h, h * 0.24, { shadow: false, flip: k % 2 === 1, rot: Math.sin(t * 3 + k * 1.7) * 0.18 }),
    );
  }

  protected override drawThings(
    add: (x: number, y: number, draw: () => void) => void,
    seeThrough: (x: number, y: number, size: number) => number,
    pulse: number,
  ) {
    super.drawThings(add, seeThrough, pulse);
    const ctx = this.ctx;
    const fd = this.fd;
    const f = this.f;
    const t = this.time;
    const hold = this.holding();

    // Crops in the beds: seeds, a sprout, a young plant, the ripe plant.
    f.beds.forEach((b, i) => {
      if (!b.crop) return;
      const crop = CROPS[b.crop];
      const thirsty = b.water <= 0.02 && b.grow < 1;
      this.bedPlants(i).forEach(([x, y], k) => {
        if ((b.eaten ?? 0) & (1 << k)) return;
        add(x, y + 6, () => {
          // Just watered: the plants stretch up and settle again.
          const since = t - (this.perked.get(i) ?? -9) - k * 0.08;
          const perk = since > 0 && since < 0.8 ? Math.sin((since / 0.8) * Math.PI) * 0.16 : 0;
          const sway = Math.sin(t * 1.6 + i + k) * 0.04;
          if (b.grow < 0.12) {
            // Just sown: little dots of seed in the earth (once they have landed there).
            const sw = this.sowing;
            if (sw && sw.bed === i && k >= sw.landed) return;
            ctx.fillStyle = '#f3e3b0';
            for (let d = 0; d < 3; d++) {
              ellipse(ctx, x - 8 + d * 8, y + 2 - (d % 2) * 3, 2.4, 1.8);
              ctx.fill();
            }
          } else if (b.grow < 0.4) {
            this.sprite('g-sprout', x, y + 6, (18 + b.grow * 40) * (1 + perk), { rot: sway, shadow: false });
          } else {
            const h = crop.h * (0.45 + 0.55 * Math.min(1, (b.grow - 0.4) / 0.6));
            this.sprite(crop.plant, x, y + 6, h * (1 + perk), { rot: sway, shadow: false, alpha: thirsty ? 0.85 : 1 });
          }
          // Aphids on the plant: a little crowd of them, clinging to the stalk (a bit of a shiver).
          const hunt = this.hunts.find((h) => h.bed === i);
          if ((b.bugs || (hunt && hunt.eaten < LICE - k * 2)) && b.grow >= 0.12) this.sprite('luizen', x + 6, y - 10, 24, { shadow: false, rot: 0.2 + Math.sin(t * 5 + i + k) * 0.06 });
        });
      });
      const [x, y] = fd.beds[i];
      // More of them crawling all over the bed, each on a looping path of its own, turning round as it goes.
      if (b.bugs) {
        for (let n = 0; n < LICE; n++) {
          const p = this.lousePos(i, n, t);
          add(p.x, p.y + 2, () => this.sprite('luis', p.x, p.y, 21, { flip: p.right, lift: Math.abs(Math.sin(t * 14 + n)) * 1.5, rot: Math.sin(t * 9 + n) * 0.08 }));
        }
      }
      if (thirsty) add(x, y + 40, () => this.drawDrop(x + BED.w / 2 - 6, y - 30 - pulse * 4));
      if (this.ripe(b) && this.reachedTask('harvest')) add(x, y + 40, () => this.drawSparkle(x + BED.w / 2 - 8, y - crop.h - 4, pulse));
    });

    // Seeds flying from the bag to the bed, and the crumbs of earth where they land.
    if (this.sowing) add(this.p.x, this.p.y + 1, () => this.drawSowing());
    if (this.filling) add(this.p.x, this.p.y + 1, () => this.drawFilling());
    for (const h of this.hunts) this.drawHunt(h, add);
    const lyingBarrow = this.barrowLying();
    if (lyingBarrow && this.barrowLoad().length) add(lyingBarrow.x, lyingBarrow.y - 0.5, () => this.drawBarrowLoad(lyingBarrow.x, lyingBarrow.y, 56 * 1.1, !!lyingBarrow.flip));
    this.crumbs = this.crumbs.filter((c) => t - c.t0 < 0.5);
    this.crumbs.forEach((c) =>
      add(c.x, c.y + 2, () => {
        const a = t - c.t0;
        ctx.fillStyle = '#5e3f27';
        ellipse(ctx, c.x + c.vx * a, c.y + c.vy * a + 260 * a * a, 1.8, 1.6);
        ctx.fill();
      }),
    );

    // Ladybugs running about: they scurry (a quick wobble), and jump up when startled.
    this.loose.forEach((b, k) => {
      if (b.caught) return;
      const h = t - b.hop;
      const lift = h < HOP ? Math.sin((h / HOP) * Math.PI) * 26 : 0;
      add(b.x, b.y, () => this.sprite('g-ladybug', b.x, b.y, 26, { flip: b.vx > 0, rot: Math.sin(t * 14 + k) * 0.07, lift, shadow: true }));
    });

    // Birds on the seeds.
    this.birds.forEach((k) => {
      const [, y] = this.fd.beds[k.bed];
      // It stands by the spot it eats next, and pecks at it now and then (faster just before it eats).
      const eaten = this.f.beds[k.bed].eaten ?? 0;
      const spot = [0, 1, 2].find((n) => !(eaten & (1 << n))) ?? 2;
      const [x] = this.bedPlants(k.bed)[spot];
      const away = k.flee > 0 ? (t - k.flee) / 1.2 : 0;
      const land = Math.min(1, (t - k.t0) / 0.8);
      const bx = x + 14 + away * 300;
      const soon = k.peck - t < 1.2;
      const peck = away === 0 && land === 1 ? Math.max(0, Math.sin(t * (soon ? 16 : 5))) : 0;
      const by = y - 2 - (1 - land) * 160 - away * 260 - (away > 0 ? Math.abs(Math.sin(t * 14)) * 6 : 0);
      add(x, y + 10, () => this.sprite('g-bird', bx, by, 36, { flip: away === 0, rot: peck * -0.45, shadow: away === 0 && land === 1 }));
    });

    // The rain barrels: how full they are (rain fills them).
    fd.barrels.forEach(([x, y]) => add(x, y, () => this.sprite('regenton', x, y, 74)));

    // The seed cart, with a bag of seeds for every crop on its shelves (not the one in your hands).
    add(fd.seeds[0], fd.seeds[1], () => {
      const [cx, cy] = fd.seeds;
      const alpha = seeThrough(cx, cy, CART_H);
      this.sprite('zaadkar', cx, cy, CART_H, { alpha });
      if (!this.reachedTask('sow')) return;
      const pointed = this.pointedBag();
      const step = Math.min(1, Math.max(0, this.time - this.bagTime) * 14);
      this.bagTime = this.time;
      fd.crops.forEach((crop, k) => {
        if (hold === `packet-${crop}`) return;
        const [x, y] = this.packetAt(k);
        // The bag you point at rises off its shelf with a yellow edge around it; let go, and it settles back.
        const was = this.bagLift.get(crop) ?? 0;
        const lift = was + ((pointed === crop ? 9 : 0) - was) * step;
        this.bagLift.set(crop, lift);
        if (pointed === crop) this.drawGlow({ art: `zaad-${crop}`, x, y: y - lift, h: BAG_H }, pulse);
        const w = this.wob(`packet:${k}`);
        this.sprite(`zaad-${crop}`, x, y, BAG_H, { shadow: false, alpha, ...w, lift: (w.lift ?? 0) + lift });
      });
    });

    // The compost heap: emptier at first, a proper heap once full.
    add(fd.heap[0], fd.heap[1], () => {
      const full = Math.min(1, f.heap / LOADS);
      // The bin shows how far it is: empty, half full, piled high, then dark finished compost.
      const art = f.heap >= LOADS + TURNS ? 'composthoop-klaar' : f.heap >= 3 ? 'composthoop' : f.heap >= 1 ? 'composthoop-half' : 'composthoop-leeg';
      this.sprite(art, fd.heap[0], fd.heap[1], 96, { ...this.wob('heap') });
      if (f.heap >= LOADS + TURNS && this.reachedTask('compost')) this.drawSparkle(fd.heap[0] + 40, fd.heap[1] - 100, pulse);
      void full;
    });
    // The insect hotel and the poison on the barn shelf.
    add(fd.bugs[0], fd.bugs[1], () => this.sprite('bijenhotel', fd.bugs[0], fd.bugs[1], 86));
    if (this.reachedTask('pests')) fd.poisons.forEach((p, k) => this.poisonHome(k) && add(p.at[0], p.at[1], () => this.sprite(p.art, p.at[0], p.at[1], k ? 40 : 46, this.wob(`poison:${k}`))));
    if (this.reachedTask('pests')) add(fd.chemo[0], fd.chemo[1], () => this.sprite('chemobox', fd.chemo[0], fd.chemo[1], 52, this.wob('chemo')));

    // The mill, its sails turning.
    add(fd.mill[0], fd.mill[1], () => {
      const [x, y] = fd.mill;
      const H = 270;
      this.sprite('molen', x, y, H, { alpha: seeThrough(x, y, H), ...this.wob('mill') });
      const img = this.imgs.get('molen-wieken');
      if (img?.naturalWidth) {
        ctx.save();
        ctx.globalAlpha = seeThrough(x, y, H);
        ctx.translate(x, y - H * 0.8);
        ctx.rotate(this.sails);
        const S = H * 0.95;
        ctx.drawImage(img, -S / 2, -S / 2, S, S);
        ctx.restore();
      }
    });
    // The flour waits beside the mill, out of its way: a bag of its own to pick up.
    if (f.flour > 0) {
      const [x, y] = this.flourSpot();
      add(x, y, () => this.sprite('meel', x, y, 46));
    }

    // The scraps for the compost heap, lying about the farm until they are on the heap (not while carried).
    if (this.reachedTask('compost') && f.heap < LOADS) {
      const hold = this.holding();
      fd.scraps.forEach((sc, k) => {
        if (this.scrapUsed(k) || hold === `scrap-${k}`) return;
        const [x, y] = sc.at;
        const h = sc.art === 'eggshell' ? 30 : sc.art === 'leaves' ? 44 : 48;
        add(x, y, () => this.sprite(sc.art, x, y, h, this.wob(`scrap:${k}`)));
      });
    }

    // The buckets of milk waiting by the cheese dairy, until there are enough for a cheese.
    const milk = this.reachedTask('cheese') ? f.milk ?? 0 : 0;
    for (let k = 0; k < milk; k++) {
      const [x, y] = [fd.dairy[0] + 95 + (k % 2) * 30, fd.dairy[1] + 10 + Math.floor(k / 2) * 18];
      add(x, y, () => this.sprite('melkemmer', x, y, 30));
    }

    // Fresh bread: Anna holds it out to you.
    if (f.bread > 0) {
      const [ax, ay] = this.anna();
      add(ax, ay + 1, () => this.sprite('brood', ax - 16, ay - 22, 30, { shadow: false, ...this.wob('bread') }));
    }
    // Anna on her way to the kitchen with the flour, or back with the bread.
    const annaTrip = this.annaTrip;
    const annaHolds = annaTrip && tripCarry(annaTrip);
    if (annaTrip && annaHolds) {
      const w = annaTrip.who;
      add(w.x, w.y + 1, () => this.sprite(annaHolds, w.x - 16, w.y - 22, 30, { shadow: false }));
    }

    // The stable: full of cows at first, with sacks of soy from far away. Methane goes up.
    add(fd.stable[0], fd.stable[1], () => {
      const [x, y] = fd.stable;
      this.sprite(this.cowsInside() > 0 ? 'stal-vol' : 'stal', x, y, STABLE_H, { alpha: seeThrough(x, y, STABLE_H), ...this.wob('stable') });
    });
    if (this.cowsInside() > 0) {
      add(fd.stable[0] + 150 * ST, fd.stable[1] + 30, () => {
        this.sprite('soja', fd.stable[0] + 150 * ST, fd.stable[1] + 30, 64, this.wob('soja'));
        this.sprite('soja', fd.stable[0] + 150 * ST + 46, fd.stable[1] + 38, 56);
      });
    }
    if (this.burpSay && t - this.burpAt < 2.2) add(fd.stable[0], fd.stable[1] + 1, () => this.bubble(this.burpSay, fd.stable[0], fd.stable[1] - STABLE_H - 10));
    this.methane.forEach((m) =>
      add(m.x, m.y + 400, () => {
        const a = Math.min(1, m.age * 2) * (1 - m.age / 3.5) * 0.55;
        ctx.fillStyle = `rgba(150,160,120,${a})`;
        const r = (12 + m.age * 10) * m.big;
        for (const [dx, dy] of [[0, 0], [r * 0.7, 3], [-r * 0.6, 4]]) {
          ellipse(ctx, m.x + dx, m.y + dy, r * 0.7, r * 0.55);
          ctx.fill();
        }
      }),
    );

    // The coop with its hens and eggs.
    const [cx, cy] = [fd.coop.x + 70, fd.coop.y + 60];
    add(cx, cy, () => this.sprite('kippenhok', cx, cy, 120, this.wob('coop')));
    this.hens.forEach((h) => add(h.x, h.y, () => this.sprite('kip', h.x, h.y, 34 * babyScale(h), { flip: !h.flip, rot: h.peck > 0 ? Math.sin(t * 14) * 0.15 + 0.25 * (h.flip ? -1 : 1) : 0 })));
    f.eggs.forEach(([x, y]) => add(x, y, () => this.sprite('ei-los', x, y, 20)));
    // The pigs in the sty, the slaughterhouse and the butcher's.
    this.drawButcher(add, seeThrough);

    // Sheep and cows in the meadow; cows that follow you.
    this.sheep.forEach((s) => add(s.x, s.y, () => this.sprite('schaap', s.x, s.y, 50, { flip: !s.flip })));
    this.grazing.forEach((c) => add(c.x, c.y, () => this.sprite('koe', c.x, c.y, 74 * babyScale(c), { flip: !c.flip, rot: c.peck > 0 ? 0.06 : 0 })));
    this.following.forEach((c) => add(c.x, c.y, () => this.sprite('koe', c.x, c.y - Math.abs(Math.sin(t * 7)) * 3, 74, { flip: !c.flip })));

    // Fences.
    for (const { pen, posts } of this.fences()) {
      const gate = pen.gate;
      posts.forEach(([x, y], k) => {
        const next = posts[(k + 1) % posts.length];
        const joined = next && dist(x, y, next[0], next[1]) < 40;
        add(x, y, () => {
          ctx.strokeStyle = '#7a5230';
          ctx.lineCap = 'round';
          if (joined) {
            ctx.lineWidth = 5;
            for (const up of [16, 30]) {
              ctx.beginPath();
              ctx.moveTo(x, y - up);
              ctx.lineTo(next[0], next[1] - up);
              ctx.stroke();
            }
          }
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y - 38);
          ctx.stroke();
        });
      });
      void gate;
    }

    // The orchard: apple, pear and cherry trees.
    fd.orchard.forEach(([x, y], i) =>
      add(x, y, () => {
        const alpha = seeThrough(x, y, TREE_H);
        const wob = this.wob(`orchard:${i}`);
        this.sprite('tree', x, y, TREE_H, { alpha, ...wob });
        // The ripe fruit hanging in the crown (it sways with the tree).
        const n = f.fruit?.[i] ?? FRUIT_SPOTS.length;
        FRUIT_SPOTS.slice(0, n).forEach(([dx, dy]) => this.sprite(ORCHARD[i % ORCHARD.length], x + dx * TREE_H, y - dy * TREE_H + 9, 18, { shadow: false, alpha, rot: wob.rot ?? 0 }));
      }),
    );
    this.drawDucks(add, seeThrough);
    // Bees fly between the trees and the flowers once the island is greener.
    if (this.reached(40)) {
      for (let k = 0; k < 4; k++) {
        const q = (t * 0.12 + k * 0.25) % 1;
        const [ax, ay] = fd.orchard[k % fd.orchard.length];
        const bx = 1150 + k * 160;
        const by = 420;
        const s = Math.sin(q * Math.PI);
        const x = ax + (bx - ax) * s;
        const y = ay - 60 + (by - ay) * s + Math.sin(t * 9 + k) * 6;
        add(x, y + 80, () => this.sprite('bee', x, y, 18, { shadow: false, flip: Math.cos(q * Math.PI) < 0 }));
      }
    }

    // The tractor, when nobody drives it.
    if (!this.driving) add(f.tractor[0], f.tractor[1], () => this.drawTractor(f.tractor[0], f.tractor[1], false, false));

    // The market: the stall, the crates with what you brought, the lorry with food from far away.
    // The stall is one whole: what you brought lies in its crates, a kind of food in each, a few to a crate.
    add(fd.stall[0], fd.stall[1], () => {
      const [x, y] = fd.stall;
      const alpha = seeThrough(x, y, STALL_H);
      this.sprite('marktkraam-kisten', x, y, STALL_H, { alpha, ...this.wob('stall') });
      this.stallCrates().forEach((arts, k) => {
        const [cx, cy] = this.crateAt(k);
        const gap = arts.length > 3 ? 6 : 7;
        arts.forEach((art, p) => this.sprite(picOf(art), cx - ((arts.length - 1) * gap) / 2 + p * gap, cy + 1 - (p % 2) * 3, 19, { shadow: false, alpha }));
      });
         this.drawOrders(x - STALL_H * 0.55, y - STALL_H * 0.42, alpha);
    });
    if (hold && (hold === 'egg' || hold === 'bread' || (hold.startsWith('crop-') && hold !== 'crop-schoof'))) {
      add(fd.stall[0], fd.stall[1] - 1, () => {
        ctx.strokeStyle = `rgba(255,255,255,${0.5 + pulse * 0.4})`;
        ctx.lineWidth = 4;
        ellipse(ctx, fd.stall[0], fd.stall[1] + 4, 110 + pulse * 4, 24 + pulse * 2);
        ctx.stroke();
      });
    }
    this.drawHarbour(add);

    // Customers.
    this.customers.forEach((c) =>
      add(c.x, c.y, () => {
        const moving = c.path.length > 0;
        const pose: Pose = { facing: moving ? 'side' : 'up', flip: c.flip, phase: c.phase, moving, time: t + c.x };
        drawPerson(ctx, c.x, c.y, c.look, pose);
        if (c.state === 'wait' && !this.serving) this.drawWant(c.x, c.y - 100, pulse);
        if (c.happy && t - c.happy < 2) this.bubble(c.bye ? this.ft.market.bye : this.ft.market.thanks[Math.floor(c.happy) % this.ft.market.thanks.length], c.x, c.y - 96);
      }),
    );
  }


  /** Seeds from the shaken bag: a small handful flies in an arc to each planting spot in turn. */
  /** The aphids are all gone (no bed has them, no ladybugs still at work): time to get rid of the poison. */
  private aphidsGone(): boolean {
    return this.task() === 'pests' && !!this.f.pests && !this.hunts.length && !this.f.beds.some((b) => b.bugs);
  }

  /** Poison k stands in its place by the field: not in your hands, not put down elsewhere, not in the chemobox. */
  private poisonHome(k: number): boolean {
    const tag = tagOf(`poison-${k}`);
    const is = (c: Carry | null | undefined) => c?.kind === 'thing' && c.tag === tag;
    return !this.chemIn(k) && !is(this.s.carry) && !this.droppedHere().some((d) => is(d.carry));
  }

  private chemIn(k: number): boolean {
    return !!((this.f.chem ?? 0) & (1 << k));
  }

  /** How many poisons are in the chemobox. */
  private chemCount(): number {
    return this.fd.poisons.filter((_, k) => this.chemIn(k)).length;
  }

  /** Where aphid n on bed i crawls at time t: each on a looping path of its own over the bed. */
  private lousePos(i: number, n: number, t: number) {
    const [x, y] = this.fd.beds[i];
    const dir = n % 2 ? 1 : -1;
    const u = t * (0.3 + n * 0.04) * dir + n * 1.3;
    return { x: x + Math.sin(u) * BED.w * 0.42, y: y + Math.sin(u * 1.7 + n) * BED.h * 0.3, right: Math.cos(u) * dir > 0 };
  }

  /**
   * Ladybugs set free on a bed: two of them hop out of the jar, each walks from aphid to aphid and eats it
   * (the aphids that are left keep crawling), and when all are gone they lift off and fly away.
   */
  private drawHunt(h: (typeof this.hunts)[number], add: (x: number, y: number, draw: () => void) => void) {
    const t = this.time;
    const q = t - h.t0;
    if (q < 0) return;
    const [bx, by] = this.fd.beds[h.bed];
    const eatAt = (n: number) => h.t0 + HUNT_IN + 0.5 + n * HUNT_GAP;
    // The aphids not eaten yet.
    for (let n = h.eaten; n < LICE; n++) {
      const p = this.lousePos(h.bed, n, t);
      add(p.x, p.y + 2, () => this.sprite('luis', p.x, p.y, 21, { flip: p.right, lift: Math.abs(Math.sin(t * 14 + n)) * 1.5, rot: Math.sin(t * 9 + n) * 0.08 }));
    }
    for (let k = 0; k < PER_BED; k++) {
      // This ladybug's aphids: every other one.
      const mine = [...Array(LICE).keys()].filter((n) => n % PER_BED === k);
      const landed = { x: bx - 30 + k * 60, y: by + 6 };
      let x: number, y: number, lift = 0, alpha = 1, flip = k === 0;
      if (q < HUNT_IN) {
        // Out of the jar and onto the bed, in a little hop.
        const u = q / HUNT_IN;
        x = h.from.x + (landed.x - h.from.x) * u;
        y = h.from.y + (landed.y - h.from.y) * u;
        lift = Math.sin(u * Math.PI) * 30;
      } else if (t < eatAt(mine[mine.length - 1])) {
        // Walking to the next aphid, from where the last one was eaten.
        const next = mine.find((n) => t < eatAt(n))!;
        const prev = mine[mine.indexOf(next) - 1];
        const t0 = prev === undefined ? h.t0 + HUNT_IN : eatAt(prev);
        const from = prev === undefined ? landed : this.lousePos(h.bed, prev, t0);
        const to = this.lousePos(h.bed, next, t);
        const u = Math.min(1, (t - t0) / (eatAt(next) - t0));
        const e = u * u * (3 - 2 * u);
        x = from.x + (to.x - from.x) * e;
        y = from.y + (to.y - from.y) * e;
        flip = to.x > from.x;
        lift = Math.abs(Math.sin(t * 16 + k)) * 1.5;
      } else {
        // All eaten: a moment of rest, then up and away.
        const last = this.lousePos(h.bed, mine[mine.length - 1], eatAt(mine[mine.length - 1]));
        const u = Math.max(0, (t - eatAt(LICE - 1) - 0.35) / (h.t0 + HUNT_END - eatAt(LICE - 1) - 0.35));
        x = last.x + u * (k ? 60 : -60);
        y = last.y;
        lift = u * u * 140;
        alpha = 1 - u;
        flip = k === 1;
      }
      const sx = x, sy = y;
      add(sx, sy + 3, () => this.sprite('g-ladybug', sx, sy, 24, { flip, lift, alpha, rot: Math.sin(t * 12 + k) * 0.08, shadow: lift < 20 }));
    }
  }

  /** Clumps of compost jumping from the top of the heap into the bucket in your hands, one after another. */
  private drawFilling() {
    const fl = this.filling;
    if (!fl) return;
    const ctx = this.ctx;
    const t = this.time - fl.t0;
    const [hx, hy] = this.fd.heap;
    const hands = this.hands();
    const [ax] = this.facingStep();
    // Into the opening of the bucket, which hangs from the hand.
    const bx = hands.x + ax * 6;
    const by = hands.y + 2;
    ctx.save();
    ctx.strokeStyle = 'rgba(43,29,20,.8)';
    ctx.lineWidth = 1.5;
    for (let k = 0; k < FILL_CLUMPS; k++) {
      const q = (t - 0.12 - k * ((FILL - 0.5) / FILL_CLUMPS)) / 0.38;
      if (q < 0 || q >= 1) continue;
      const sx = hx - 20 + ((k * 37) % 40);
      const sy = hy - 62;
      const x = sx + (bx - sx) * q;
      const y = sy + (by - sy) * q - Math.sin(q * Math.PI) * (34 + (k % 3) * 8);
      const r = 6.5 + (k % 2) * 2;
      ctx.fillStyle = k % 4 === 2 ? '#5e3f27' : '#3e2a1a';
      ellipse(ctx, x, y, r, r * 0.8);
      ctx.fill();
      ctx.stroke();
      // A crumb or two trailing behind.
      ctx.fillStyle = '#6b4426';
      ellipse(ctx, x - (bx - sx) * 0.05, y + 4, 1.8, 1.6);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawSowing() {
    const sw = this.sowing;
    if (!sw) return;
    const ctx = this.ctx;
    const t = this.time - sw.t0;
    const hands = this.hands();
    const [ax] = this.facingStep();
    // The open top of the bag, shaking along with the hand.
    const sx = hands.x + ax * 22;
    const sy = hands.y - 12;
    ctx.save();
    ctx.fillStyle = '#f3e3b0';
    ctx.strokeStyle = '#6b4a2a';
    ctx.lineWidth = 1.2;
    this.bedPlants(sw.bed).forEach(([px, py], k) => {
      const land = SOW_FIRST + k * SOW_GAP;
      const q = (t - (land - SOW_FLY)) / SOW_FLY;
      if (q < 0 || q >= 1) return;
      for (let n = 0; n < 4; n++) {
        // Each seed a little apart, a little later, along an arc up and down.
        const u = Math.min(1, Math.max(0, q * 1.15 - n * 0.05));
        const ex = px - 6 + n * 4;
        const ey = py + 1 - (n % 2) * 2;
        const x = sx + (ex - sx) * u;
        const y = sy + (ey - sy) * u - Math.sin(u * Math.PI) * (22 + n * 3);
        ellipse(ctx, x, y, 2.2, 1.7);
        ctx.fill();
        ctx.stroke();
      }
    });
    ctx.restore();
  }

  /** A drop of water above a bed that is thirsty. */
  private drawDrop(x: number, y: number) {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = '#4ec3ff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, y - 14);
    ctx.quadraticCurveTo(x + 10, y, x + 7, y + 4);
    ctx.arc(x, y + 3, 7, 0.15, Math.PI - 0.15);
    ctx.quadraticCurveTo(x - 10, y, x, y - 14);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawSparkle(x: number, y: number, pulse: number) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(this.time * 0.8);
    ctx.fillStyle = '#ffd23f';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    const r = 9 + pulse * 3;
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const rr = k % 2 ? r * 0.42 : r;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  /**
   * The order board on the stall's corner: what customers asked for and the stall did not have, with how
   * many of it lie in the crates already. When it is all there, the row turns green and they come back.
   */
  private drawOrders(x: number, y: number, alpha: number) {
    const list = this.orders();
    if (!list.length) return;
    const ctx = this.ctx;
    const row = 30;
    const w = 92;
    const h = 12 + list.length * row;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    // The post it hangs from.
    ctx.fillStyle = '#9a6a3c';
    ctx.fillRect(x - 3, y, 6, STALL_H * 0.42);
    ctx.strokeRect(x - 3, y, 6, STALL_H * 0.42);
    ctx.fillStyle = '#fff6df';
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - h, w, h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.font = "600 15px 'Fredoka Variable', sans-serif";
    ctx.textBaseline = 'middle';
    list.forEach((o, k) => {
      const ry = y - h + 6 + k * row + row / 2;
      const have = Math.min(o.n, this.f.stock[o.art] ?? 0);
      const full = have >= o.n;
      if (full) {
        ctx.fillStyle = '#bfe7a4';
        ctx.beginPath();
        ctx.roundRect(x - w / 2 + 4, ry - row / 2 + 2, w - 8, row - 4, 6);
        ctx.fill();
      }
      ctx.globalAlpha = alpha;
      this.sprite(picOf(o.art), x - w / 2 + 22, ry + 11, 24, { shadow: false, alpha });
      ctx.fillStyle = INK;
      ctx.textAlign = 'left';
      ctx.fillText(full ? `${o.n} ✓` : `${have}/${o.n}`, x - 6, ry + 1);
    });
    ctx.restore();
  }

  /** A coin above a customer: they want something. */
  private drawWant(x: number, y: number, pulse: number) {
    this.sprite('munt', x, y - pulse * 5, 30, { shadow: false });
  }

  // ---------- the slaughterhouse and the butcher's (the job 'butcher', see butcher.ts) ----------

  /** How many of this animal went to the slaughterhouse: they are gone from the farm for good. */
  private goneOf(b: Beast): number {
    return this.f.gone?.[b] ?? 0;
  }

  /** The animal the job asks for now: first a pig, then a hen, then a cow (null when the job is not at hand). */
  private nextBeast(): Beast | null {
    if (this.task() !== 'butcher') return null;
    return BEASTS[this.st.jobs[this.active()]?.[0] ?? 0] ?? null;
  }

  private beastPen(b: Beast): Pen {
    return b === 'pig' ? this.fd.sty : b === 'hen' ? this.fd.coop : this.fd.meadow;
  }

  /** The animals of this kind on the farm now: the pigs in the sty, the hens in the coop, the cows in the meadow. */
  private herdOf(b: Beast): Walker[] {
    return b === 'pig' ? this.pigs : b === 'hen' ? this.hens : this.grazing;
  }

  private slaughterDoor(): [number, number] {
    const [x, y] = this.fd.slaughter ?? [0, 0];
    return [x + DOOR[0] * SLAUGHTER_H, y - DOOR[1] * SLAUGHTER_H];
  }

  private crateSpot(): [number, number] {
    const [x, y] = this.fd.slaughter ?? [0, 0];
    return [x + CRATE[0], y + CRATE[1]];
  }

  private shopDoor(): [number, number] {
    const [x, y] = this.fd.butcher ?? [0, 0];
    return [x + SHOP_DOOR[0] * BUTCHER_H, y - SHOP_DOOR[1] * BUTCHER_H];
  }

  /** The hens in the coop and the pigs in the sty: as many as did not go to the slaughterhouse. */
  private fillPens() {
    const fd = this.fd;
    const walker = (pen: Pen, pad: number): Walker => {
      const [x, y] = somewhere(pen, pad);
      return { x, y, tx: x, ty: y, wait: Math.random() * 3, flip: Math.random() < 0.5, peck: 0 };
    };
    this.hens = Array.from({ length: Math.max(1, HENS - this.goneOf('hen') + this.bornOf('hen')) }, () => walker(fd.coop, 30));
    this.pigs = Array.from({ length: Math.max(0, PIGS - this.goneOf('pig') + this.bornOf('pig')) }, () => walker(fd.sty, 40));
    this.markYoung('hen');
    this.markYoung('pig');
  }

  private bornOf(b: Beast): number {
    return this.f.born?.[b] ?? 0;
  }

  /** After loading: the babies still growing up are the last animals of their kind. */
  private markYoung(b: Beast) {
    const herd = this.herdOf(b);
    (this.f.young ?? []).filter((y) => y.b === b).forEach((y, k) => {
      const w = herd[herd.length - 1 - k];
      if (w) w.baby = y;
    });
  }

  /** How many of this animal the farm has: in its pen, and the cows in the stable. */
  private herdSize(b: Beast): number {
    return this.herdOf(b).length + (b === 'cow' ? Math.max(0, this.cowsInside()) + this.following.length : 0) + (this.led?.beast === b ? 1 : 0);
  }

  /** Only one of a kind left (after the slaughterhouse): a baby is born, and walks in its pen. */
  private birth(b: Beast) {
    const f = this.f;
    const pen = this.beastPen(b);
    const [x, y] = b === 'cow' ? this.dryWay(-1, -1, pen, 70) : somewhere(pen, 40);
    const baby: Young = { b, age: 0 };
    (f.young ??= []).push(baby);
    f.born = { pig: this.bornOf('pig'), hen: this.bornOf('hen'), cow: this.bornOf('cow') };
    f.born[b] += 1;
    if (b === 'cow') f.cows += 1;
    this.herdOf(b).push({ x, y, tx: x, ty: y, wait: 3, flip: Math.random() < 0.5, peck: 0, baby });
    this.burst(x, y - 16, 10, '#ffffff');
    voice(BEAST_ART[b], { vol: 0.6 });
    this.note(this.ft.hints[`born-${b}`] ?? '');
    this.save();
  }

  /** The slaughterhouse is open for more animals: the job there is done. The meat goes to your stall. */
  private extraMeat(): boolean {
    return !!this.fd.slaughter && this.reachedTask('butcher') && this.task() !== 'butcher';
  }

  private butcherOn(dt: number) {
    const t = this.time;
    if (this.ruudTrip && !stepTrip(this.ruudTrip, dt)) this.ruudTrip = null;
    // The babies grow up.
    const young = this.f.young;
    if (young?.length) {
      for (const y of young) y.age += dt;
      const grown = young.filter((y) => y.age >= GROW_UP);
      if (grown.length) {
        this.f.young = young.filter((y) => y.age < GROW_UP);
        for (const b of BEASTS) for (const w of this.herdOf(b)) if (w.baby && grown.includes(w.baby)) w.baby = undefined;
        this.save();
      }
    }
    // Only one of a kind left, after the slaughterhouse took the others: a baby is born.
    if (!this.inside && !this.led) for (const b of BEASTS) if (this.goneOf(b) > 0 && this.herdSize(b) <= 1) this.birth(b);
    // The pigs potter about the sty, slowly.
    for (const w of this.pigs) {
      if (w.wait > 0) {
        w.wait -= dt;
        continue;
      }
      const d = dist(w.x, w.y, w.tx, w.ty);
      if (d < 3) {
        w.wait = 2 + Math.random() * 5;
        [w.tx, w.ty] = somewhere(this.fd.sty, 40);
        continue;
      }
      const step = Math.min(d, 26 * dt);
      w.flip = w.tx < w.x;
      w.x += ((w.tx - w.x) / d) * step;
      w.y += ((w.ty - w.y) / d) * step;
    }
    // The animal you lead walks after you, over the trail you walked.
    const led = this.led;
    if (led) {
      const c = led.w;
      const p = this.p;
      const tail = c.trail[c.trail.length - 1] ?? [c.x, c.y];
      if (dist(p.x, p.y, tail[0], tail[1]) > 12) c.trail.push([p.x, p.y]);
      const keep = led.beast === 'cow' ? 72 : led.beast === 'pig' ? 58 : 42;
      let budget = 210 * dt;
      while (budget > 0 && c.trail.length && dist(c.x, c.y, p.x, p.y) > keep) {
        const [tx, ty] = c.trail[0];
        const d = dist(c.x, c.y, tx, ty);
        c.flip = tx < c.x;
        if (d <= budget) {
          c.x = tx;
          c.y = ty;
          budget -= d;
          c.trail.shift();
        } else {
          c.x += ((tx - c.x) / d) * budget;
          c.y += ((ty - c.y) / d) * budget;
          budget = 0;
        }
      }
    }
    // In through the door; a while later what it gives comes out, one piece at a time, into the crate.
    const inn = this.inside;
    if (inn) {
      const age = t - inn.t0;
      const meat = MEAT[inn.beast];
      const [dx, dy] = this.slaughterDoor();
      const [cx, cy] = this.crateSpot();
      // The door falls shut behind the animal, a little steam hisses from the chimney, and the door opens again.
      const heard = inn.heard ?? 0;
      if (heard < 1 && age >= WALK_IN + 0.25) {
        inn.heard = 1;
        this.sfx('door-shut', dx, dy, 800);
      } else if (heard === 1 && age >= WALK_IN + 1.2) {
        inn.heard = 2;
        this.sfx('steam', dx, dy, 800, { dur: 1.6, vol: 0.6 });
      } else if (heard === 2 && age >= INSIDE - 0.3) {
        inn.heard = 3;
        this.sfx('door', dx, dy, 800);
      }
      if (age >= INSIDE + inn.sent * OUT_GAP && inn.sent < meat.length) {
        this.flights.push({ t0: t, dur: 0.6, from: { x: dx, y: dy - 20 }, to: () => ({ x: cx, y: cy - CRATE_H * 0.5 }), item: { kind: 'thing', art: meat[inn.sent], tag: '' }, scale: 0.75 });
        inn.sent += 1;
        // It lands in the crate.
        this.sfx('thud', cx, cy, 800, { vol: 0.6, at: 0.55 });
      }
      if (age >= INSIDE + meat.length * OUT_GAP + 0.5) {
        this.inside = null;
        this.cheer(cx, cy - 40);
        this.note(this.ft.hints[`out-${inn.beast}`] ?? '');
      }
    }
  }

  // ---------- the runner ducks in the orchard (job 'eenden') ----------
  //
  // Slugs and snails eat the leaves of the fruit trees. A farm can spread poison pellets, which also kill the
  // hedgehogs and birds that eat slugs; or it keeps runner ducks, which eat the slugs and leave droppings that
  // feed the trees. Open the duck house by the pond, call the ducks (they swim, then follow you in a row),
  // bring them to the trees: there they go on a slug hunt (Slakken.tsx). From then on they live in the orchard.

  private duckSave() {
    return (this.f.ducks ??= {});
  }

  /** In front of the duck house, where its ramp comes down. */
  private hokDoor(): [number, number] {
    const [x, y] = this.fd.ducks!.house;
    return [x - 10, y + 22];
  }

  /** Inside the orchard: where the ducks are set free among the trees (between the trunks and the pond). */
  /**
   * Brought the ducks to the trees: you stand right by an orchard tree, and the whole row is with you (the last
   * duck close behind, not still at the pond).
   */
  private ducksAtTrees(): boolean {
    const p = this.p;
    const by = this.fd.orchard.some(([tx, ty]) => dist(p.x, p.y, tx, ty + 10) < 80);
    const last = this.ducks[this.ducks.length - 1];
    return by && !!last && dist(last.x, last.y, p.x, p.y) < 170;
  }

  /** Somewhere for a duck to go: on the pond while they only swim, else among the trees (now and then a swim). */
  private duckSpot(): [number, number] {
    const [px, py] = this.fd.ducks!.pond;
    const swim = !this.duckSave().out || Math.random() < 0.3;
    if (swim) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * 0.6;
      return [px + Math.cos(a) * DUCK_POND[0] * r, py + Math.sin(a) * DUCK_POND[1] * r];
    }
    const [tx, ty] = this.fd.orchard[Math.floor(Math.random() * this.fd.orchard.length)];
    return [tx + (Math.random() - 0.5) * 140, ty + 30 + Math.random() * 60];
  }

  /** Is a duck on the water (it swims) or on land (it walks)? */
  private duckWet(x: number, y: number): boolean {
    const [px, py] = this.fd.ducks!.pond;
    return ((x - px) / (DUCK_POND[0] + 6)) ** 2 + ((y - py) / (DUCK_POND[1] + 6)) ** 2 < 1;
  }

  /** The ducks as they should be now: inside the closed house, on the pond, or in the orchard. */
  private placeDucks() {
    if (!this.fd.ducks) return;
    const d = this.duckSave();
    this.ducks = [];
    this.duckTrail = [];
    if (!d.open) return;
    for (let i = 0; i < DUCKS; i++) {
      const [x, y] = this.duckSpot();
      this.ducks.push({ x, y, tx: x, ty: y, wait: Math.random() * 3, flip: Math.random() < 0.5, peck: 0, follow: false });
    }
    this.pailHome();
  }

  // The manure bucket: the ducks leave droppings in the orchard (a few at most); scoop them up with the bucket
  // from beside the duck house and empty it on the compost heap.

  private isPail(c: Carry | null | undefined): boolean {
    return c?.kind === 'thing' && !!c.tag?.startsWith('farm:-1:pail-');
  }

  /** Where the manure bucket stands when it is not in use: beside the duck house. */
  private pailSpot(): [number, number] {
    const [x, y] = this.fd.ducks!.house;
    return [x + 62, y + 8];
  }

  private pailItem(n: number): Carry {
    return { kind: 'thing', art: n > 0 ? 'mestemmer' : 'mestemmer-leeg', tag: tagOf(`pail-${n}`) };
  }

  /** One manure bucket on the island once the ducks live in the orchard: in your hands, on the ground, or beside the duck house. */
  private pailHome() {
    if (!this.duckSave().out) return;
    const all = this.droppedHere().filter((o) => this.isPail(o.carry));
    const keep = this.isPail(this.s.carry) ? 0 : 1;
    if (all.length > keep) this.s.dropped = (this.s.dropped ?? []).filter((o) => !all.slice(keep).includes(o));
    if (keep && !all.length) {
      const [x, y] = this.pailSpot();
      (this.s.dropped ??= []).push({ carry: this.pailItem(0), x, y, isle: this.isleIndex });
    }
  }

  /** Now and then a duck on land leaves a dropping in the orchard, until POO_MAX lie there. */
  private duckPoo(dt: number) {
    const d = this.duckSave();
    if (!d.out) return;
    this.nextPoo -= dt;
    if (this.nextPoo > 0) return;
    this.nextPoo = POO_SECS * (0.7 + Math.random() * 0.6);
    const poo = (d.poo ??= []);
    if (poo.length >= POO_MAX) return;
    const k = this.ducks.find((w) => !w.follow && w.wait > 0 && !this.duckWet(w.x, w.y) && (w.tree ?? -1) < 0);
    if (!k) return;
    const x = k.x + (k.flip ? -16 : 16);
    const y = k.y + 4;
    if (this.duckWet(x, y) || poo.some(([px, py]) => dist(px, py, x, y) < 30)) return;
    poo.push([Math.round(x), Math.round(y)]);
    this.sfx('plop', x, y, 400, { vol: 0.4 });
    this.save();
  }

  private duckStep(dt: number) {
    const fd = this.fd;
    if (!fd.ducks) return;
    const d = this.duckSave();
    const p = this.p;
    // A trail of where you walked: the ducks that follow you walk over it, one behind the other.
    const following = this.ducks.some((k) => k.follow);
    if (following) {
      const last = this.duckTrail[this.duckTrail.length - 1];
      if (!last || dist(p.x, p.y, last[0], last[1]) > 10) this.duckTrail.push([p.x, p.y]);
      if (this.duckTrail.length > 80) this.duckTrail.shift();
    }
    this.ducks.forEach((k, i) => {
      if (k.peck > 0) k.peck -= dt;
      let gx = k.tx;
      let gy = k.ty;
      let speed = 70;
      if (k.follow) {
        // The point on your trail this far behind you.
        let keep = 46 + i * 30;
        let [ax, ay] = [p.x, p.y];
        for (let j = this.duckTrail.length - 1; j >= 0 && keep > 0; j--) {
          const [bx, by] = this.duckTrail[j];
          keep -= dist(ax, ay, bx, by);
          [ax, ay] = [bx, by];
        }
        [gx, gy] = [ax, ay];
        speed = 230;
      } else if (k.wait > 0) {
        k.wait -= dt;
        return;
      } else if (d.out && (k.tree ?? -1) < 0) {
        // Slugs left on a tree nobody goes to yet: the nearest one.
        const free = this.fd.orchard
          .map(([tx, ty], t) => ({ x: tx, y: ty, t }))
          .filter(({ t }) => this.treeSlugs[t] && !this.ducks.some((o) => o.tree === t));
        const next = free.sort((a, b) => dist(a.x, a.y, k.x, k.y) - dist(b.x, b.y, k.x, k.y))[0];
        if (next) {
          k.tree = next.t;
          k.tx = next.x + 16;
          k.ty = next.y + 8;
          [gx, gy] = [k.tx, k.ty];
          speed = 150;
        }
      } else if ((k.tree ?? -1) >= 0) speed = 150;
      const dd = dist(k.x, k.y, gx, gy);
      if (dd < 3) {
        if (k.follow) return;
        // At a tree with slugs on it: it eats them (they are gone from the tree), then looks for the next one.
        if ((k.tree ?? -1) >= 0) {
          const [tx, ty] = this.fd.orchard[k.tree!];
          this.treeSlugs[k.tree!] = false;
          k.tree = -1;
          k.peck = 1.4;
          k.wait = 1.4;
          k.flip = tx > k.x;
          this.sfx('munch', tx, ty, 600, { vol: 0.7 });
          this.sfx('duck', tx, ty, 600, { at: 0.5, vol: 0.6 });
          this.burst(tx, ty - 30, 6, '#7ddc4a');
          return;
        }
        // There: a while of pecking (on land) or bobbing (on the water), then off to somewhere else.
        k.wait = 2 + Math.random() * 5;
        if (!this.duckWet(k.x, k.y) && d.out) k.peck = 1.2;
        [k.tx, k.ty] = this.duckSpot();
        return;
      }
      const step = Math.min(dd, (this.duckWet(k.x, k.y) ? speed * 0.5 : speed) * dt);
      k.flip = gx > k.x;
      k.x += ((gx - k.x) / dd) * step;
      k.y += ((gy - k.y) / dd) * step;
    });
    // Brought them to the trees: they run off to the slugs on the trees and eat them. Once every tree is clean,
    // the evening comes and the slug hunt begins (Slakken.tsx).
    if (following && !d.out && this.ducksAtTrees()) {
      d.out = true;
      this.treeSlugs = fd.orchard.map(() => true);
      this.ducks.forEach((k) => {
        k.follow = false;
        k.wait = Math.random() * 0.4;
        k.tree = -1;
      });
      this.duckTrail = [];
      play('duck');
      this.cheer(p.x, p.y - 60);
      this.note(this.ft.hints.ducksEat ?? '');
      this.pailHome();
      if (!this.count('ducks', p.x, p.y - 80)) this.save();
      this.huntWait = true;
    }
    if (this.huntWait && !this.treeSlugs.some(Boolean) && !this.ducks.some((k) => k.peck > 0)) {
      this.huntWait = false;
      this.huntSoon = 2.5;
    }
    if (this.huntSoon > 0) {
      this.huntSoon -= dt;
      if (this.huntSoon <= 0) this.onPlace('slakken');
    }
  }

  /** The slug hunt closed: `won` when it was played to the end. Only the first time counts for the job. */
  slakkenDone(won: boolean) {
    const [x, y] = this.fd.ducks?.house ?? [this.p.x, this.p.y];
    if (!won) return;
    const d = this.duckSave();
    d.hunts = (d.hunts ?? 0) + 1;
    this.cheer(this.p.x, this.p.y - 60);
    if (!this.count('ducks', x, y - 80)) this.save();
  }

  private duckOffers(isle: Spot) {
    const fd = this.fd;
    if (!fd.ducks || !this.reachedTask('ducks') || this.driving) return;
    const L = this.ft.labels;
    const d = this.duckSave();
    const [hx, hy] = fd.ducks.house;
    if (!d.open) {
      isle(hx, hy, 90, 'hok', L.hok ?? '', 'eendenhok', HOK_H);
      return;
    }
    if (!d.out) {
      // Call them off the pond: they follow you. Pressing a duck works too.
      if (!this.ducks.some((k) => k.follow)) this.ducks.forEach((k, i) => isle(k.x, k.y, 150, 'callducks', L.callDucks ?? '', 'g-duck', 30, { i }));
      return;
    }
    // Once they live in the orchard: the slug hunt, as often as you like.
    isle(hx, hy, 90, 'hunt', L.hunt ?? '', 'eendenhok', HOK_H);
    // The droppings: into the manure bucket (by hand you cannot), and the bucket to the compost heap.
    const hold = this.holding();
    const pail = hold?.startsWith('pail-') ? Number(hold.slice(5)) : -1;
    (d.poo ?? []).forEach(([x, y], i) => {
      if (pail >= 0 && pail < PAIL) isle(x, y, 60, 'scooppoo', L.scoopPoo ?? '', 'eendenmest', 18, { i, done: pail, of: PAIL });
      else if (!this.s.carry) isle(x, y, 60, 'poo', L.poo ?? '', 'eendenmest', 18, { i });
    });
    if (pail > 0) isle(fd.heap[0], fd.heap[1], 80, 'pailheap', L.pailHeap ?? '', 'mestemmer', 100);
    if (pail >= 0) {
      const [px, py] = this.pailSpot();
      isle(px, py, 60, 'pailback', L.putBack, pail > 0 ? 'mestemmer' : 'mestemmer-leeg', 40);
    }
  }

  private duckAct(a: Inter): boolean {
    const act = a.isle!;
    const H = this.ft.hints;
    const d = this.duckSave();
    const [hx, hy] = this.hokDoor();
    switch (act.op) {
      case 'poo': {
        // Not with your bare hands: the bucket stands by the duck house.
        const [x, y] = d.poo?.[act.i ?? -1] ?? [this.p.x, this.p.y];
        this.face(x, y);
        play('hmm');
        this.note(H.needPail ?? '');
        return true;
      }
      case 'scooppoo': {
        const poo = d.poo ?? [];
        const at = poo[act.i ?? -1];
        const hold = this.holding();
        if (!at || !hold?.startsWith('pail-')) return true;
        const n = Number(hold.slice(5)) + 1;
        poo.splice(act.i!, 1);
        const item = this.pailItem(n);
        this.s.carry = item;
        this.face(at[0], at[1]);
        this.act('dip', 0.5, item, () => play('squish'));
        this.burst(at[0], at[1] - 6, 5, '#7a8a3a');
        if (n >= PAIL) this.note(H.pailFull ?? '');
        else if (n === 1) this.note(H.pailFirst ?? '');
        this.save();
        return true;
      }
      case 'pailheap': {
        const hold = this.holding();
        const n = hold?.startsWith('pail-') ? Number(hold.slice(5)) : 0;
        if (n <= 0) return true;
        const [x, y] = this.fd.heap;
        this.face(x, y);
        this.s.carry = this.pailItem(0);
        d.manure = (d.manure ?? 0) + n;
        play('squish');
        play('good', { at: 0.2 });
        this.poked.set('heap', { t0: this.time, how: 'bounce' });
        this.burst(x, y - 50, 10, '#7a8a3a');
        this.earn(1, x, y - 90);
        this.note(H.pailHeap ?? '');
        this.save();
        return true;
      }
      case 'pailback': {
        if (!this.isPail(this.s.carry)) return true;
        const item = this.s.carry!;
        const [x, y] = this.pailSpot();
        this.s.carry = null;
        this.layDown(item, x, y);
        play('clank', { vol: 0.6 });
        this.save();
        return true;
      }
      case 'hok': {
        if (d.open) return true;
        d.open = true;
        this.face(hx, hy);
        play('creak');
        this.poked.set('hok', { t0: this.time, how: 'bounce' });
        // They come out one after the other, down the ramp and into the water.
        this.ducks = [];
        for (let i = 0; i < DUCKS; i++) {
          const [x, y] = this.duckSpot();
          this.ducks.push({ x: hx, y: hy, tx: x, ty: y, wait: 0.3 + i * 0.6, flip: false, peck: 0, follow: false });
          this.sfx('duck', hx, hy, 600, { at: 0.4 + i * 0.6, vol: 0.7 });
        }
        this.note(H.ducksOut ?? '');
        if (!this.count('ducks', hx, hy - 80)) this.save();
        return true;
      }
      case 'callducks': {
        if (d.out) return true;
        const k = this.ducks[act.i ?? 0];
        if (k) this.face(k.x, k.y);
        this.ducks.forEach((w) => (w.follow = true));
        this.duckTrail = [[this.p.x, this.p.y]];
        this.call('g-duck', this.p.x, this.p.y);
        this.hopAt = this.time;
        this.note(H.ducksFollow ?? '');
        return true;
      }
      case 'hunt': {
        this.face(hx, hy);
        play('duck');
        this.onPlace('slakken');
        return true;
      }
    }
    return false;
  }

  private duckTarget(): { x: number; y: number; h: number } | null {
    const fd = this.fd;
    if (!fd.ducks) return null;
    const d = this.duckSave();
    const [hx, hy] = fd.ducks.house;
    if (!d.open || d.out) return { x: hx, y: hy, h: HOK_H };
    if (this.ducks.some((k) => k.follow)) {
      const [tx, ty] = fd.orchard[Math.floor(fd.orchard.length / 2)];
      return { x: tx, y: ty, h: TREE_H };
    }
    const k = this.nearestOf(this.ducks);
    return k ? { x: k.x, y: k.y, h: 30 } : null;
  }

  private duckSteps(step: (k: number, done: boolean, vars?: Record<string, string | number>) => Hud['steps'][number]): Hud['steps'] {
    const d = this.duckSave();
    const following = this.ducks.some((k) => k.follow);
    return [step(0, !!d.open), step(1, !!d.out || following), step(2, !!d.out), step(3, (d.hunts ?? 0) > 0)];
  }

  private drawDucks(add: (x: number, y: number, draw: () => void) => void, seeThrough: (x: number, y: number, size: number) => number) {
    const fd = this.fd;
    if (!fd.ducks) return;
    const t = this.time;
    const d = this.duckSave();
    const [hx, hy] = fd.ducks.house;
    add(hx, hy, () => this.sprite('eendenhok', hx, hy, HOK_H, { alpha: seeThrough(hx, hy, HOK_H), ...this.wob('hok') }));
    // Slugs and snails on the trees, until the ducks live there; after that a few droppings: manure.
    fd.orchard.forEach(([x, y], i) => {
      if (!d.out || this.treeSlugs[i]) {
        // Two crawling up the trunk, one on its way over the grass.
        add(x + 9, y + 1, () => {
          this.sprite('naaktslak', x + 9, y - 22 + Math.sin(t * 0.8 + i) * 3, 24, { shadow: false, rot: -1.45 });
          this.sprite(i % 2 ? 'naaktslak' : 'slak', x - 7, y - 46 + Math.sin(t * 0.6 + i) * 3, 22, { shadow: false, rot: 1.45, flip: true });
        });
        add(x - 24, y + 14, () => this.sprite(i % 2 ? 'slak' : 'naaktslak', x - 26 + Math.sin(t * 0.5 + i) * 4, y + 14, 20, { shadow: false, flip: true }));
      }
    });
    for (const [x, y] of d.poo ?? []) add(x, y, () => this.sprite('eendenmest', x, y, 18, { shadow: false }));
    for (const k of this.ducks) {
      const wet = this.duckWet(k.x, k.y);
      add(k.x, k.y, () => {
        if (wet) this.sprite('g-duck', k.x, k.y + 4 + Math.sin(t * 2 + k.x) * 1.5, 30, { flip: k.flip, shadow: false });
        else {
          const walking = !k.follow ? k.wait <= 0 : true;
          const waddle = walking ? Math.sin(t * 14 + k.x * 0.1) * 0.08 : 0;
          this.sprite(k.peck > 0 ? 'loopeend-pik' : 'loopeend', k.x, k.y, 46, { flip: k.flip, rot: waddle });
        }
      });
    }
  }

  private butcherOffers(isle: Spot, hands: Spot, offer: Offer) {
    const fd = this.fd;
    if (!fd.slaughter || !fd.butcher || this.inside) return;
    const L = this.ft.labels;
    const hold = this.holding();
    // Or hand it straight to Ruud, where he stands outside his shop: he carries it in, and you follow.
    const ruud = this.def.npcs.find((n) => n.id === 'ruud');
    const extra = this.extraMeat();
    if (ruud && !this.ruudTrip && ((hold === 'meat' && !extra) || this.meatIn)) isle(ruud.x, ruud.y, 90, 'ruud', (hold === 'meat' ? L.ruud : L.slagerij) ?? '', 'kist', dollTall(ruud.look) + 8, { person: true });
    // After the job the meat is for your stall (see the stall's offers): only putting it back here.
    if (hold === 'meat' && extra) {
      const [cx, cy] = this.crateSpot();
      isle(cx, cy, 60, 'putback', L.putBack, 'kist', CRATE_H);
      return;
    }
    if (hold === 'meat') {
      const [x, y] = this.shopDoor();
      isle(x, y, 110, 'slagerij', L.slagerij ?? '', 'slagerij', BUTCHER_H);
      const [cx, cy] = this.crateSpot();
      isle(cx, cy, 60, 'putback', L.putBack, 'kist', CRATE_H);
      return;
    }
    if (this.meatIn) return;
    // The shop stays open once you reached the job, also when it is done: guess again which animal each cut
    // comes from, as often as you like. No animal goes anywhere for it.
    if (this.reachedTask('butcher')) {
      const [x, y] = this.shopDoor();
      isle(x, y, 110, 'meatgame', L.meatGame ?? '', 'slagerij', BUTCHER_H);
    }
    if (this.f.meat) {
      const [cx, cy] = this.crateSpot();
      hands(cx, cy, 70, 'meat', L.meat ?? '', 'kist', CRATE_H);
      return;
    }
    const led = this.led;
    if (led) {
      const [dx, dy] = this.slaughterDoor();
      isle(dx, dy + 40, 120, 'slaughter', L.slaughter ?? '', BEAST_ART[led.beast], BEAST_H[led.beast]);
      // Not for the slaughterhouse after all? Put it back, wherever you are (like getting off the
      // tractor): it goes back into its pen. Near the slaughterhouse door that door goes first.
      if (!this.p.moving) offer('isle', this.p.x, this.p.y, 1, { isle: { op: 'unlead', job: this.active(), label: L.putBack, art: BEAST_ART[led.beast], tall: BEAST_H[led.beast] } });
      return;
    }
    // Press the animal itself (you go into its pen through the gate): this one comes along.
    const b = this.nextBeast();
    if (b && !this.driving) this.herdOf(b).forEach((w, i) => hands(w.x, w.y, 64, 'lead', L[`lead-${b}`] ?? '', BEAST_ART[b], BEAST_H[b], { i, id: b }));
    // After the job: more animals can go, for meat at the stall. Not the babies, and never the last one.
    if (extra && !this.driving) {
      for (const k of BEASTS) {
        const herd = this.herdOf(k);
        if (herd.filter((w) => !w.baby).length < 2) continue;
        // A cow with milk is for milking first (the same press).
        herd.forEach((w, i) => !w.baby && !(k === 'cow' && this.milkable(w) && this.reachedTask('cheese')) && hands(w.x, w.y, 56, 'lead', L[`lead-${k}`] ?? '', BEAST_ART[k], BEAST_H[k], { i, id: k }));
      }
    }
  }

  private butcherAct(a: Inter): boolean {
    const act = a.isle!;
    const H = this.ft.hints;
    const f = this.f;
    switch (act.op) {
      case 'lead': {
        const b = this.nextBeast() ?? (this.extraMeat() ? (act.id as Beast | undefined) : undefined);
        if (!b || !BEASTS.includes(b) || this.led) return true;
        const list = this.herdOf(b);
        const w = list[act.i ?? -1] ?? this.nearestOf(list.filter((o) => !o.baby));
        if (!w || w.baby) return true;
        list.splice(list.indexOf(w), 1);
        // It follows you, out through the gate the way you walk.
        this.led = { beast: b, w: { ...w, trail: [] } };
        this.face(w.x, w.y);
        this.call(BEAST_ART[b], w.x, w.y);
        this.hopAt = this.time;
        this.note(H[`lead-${b}`] ?? '');
        return true;
      }
      case 'unlead': {
        const led = this.led;
        if (!led) return true;
        const pen = this.beastPen(led.beast);
        const [x, y] = somewhere(pen, 40);
        this.herdOf(led.beast).push({ x, y, tx: x, ty: y, wait: 2, flip: false, peck: 0 });
        this.led = null;
        voice(BEAST_ART[led.beast], { vol: 0.7 });
        return true;
      }
      case 'slaughter': {
        const led = this.led;
        if (!led) return true;
        // From now on this animal is gone from the farm: saved, so it does not come back.
        f.gone = { pig: this.goneOf('pig'), hen: this.goneOf('hen'), cow: this.goneOf('cow') };
        f.gone[led.beast] += 1;
        // One cow fewer in the meadow, for good.
        if (led.beast === 'cow') f.cows = Math.max(0, f.cows - 1);
        f.meat = led.beast;
        this.inside = { beast: led.beast, t0: this.time, x: led.w.x, y: led.w.y, flip: led.w.flip, sent: 0 };
        this.led = null;
        const [dx, dy] = this.slaughterDoor();
        this.face(dx, dy);
        play('door');
        this.save();
        return true;
      }
      case 'meat': {
        if (!f.meat) return true;
        const [cx, cy] = this.crateSpot();
        this.take('meat', 'kist', cx, cy - 20);
        this.note((this.extraMeat() ? H.meatStall : H.meatTake) ?? '');
        return true;
      }
      case 'ruud': {
        const ruud = this.def.npcs.find((n) => n.id === 'ruud');
        if (!ruud || this.ruudTrip || !f.meat) return true;
        const go = () => {
          this.meatIn = true;
          this.ruudTrip = startTrip({ who: ruud, home: [ruud.x, ruud.y], door: this.shopDoor(), carryIn: 'kist', carryOut: null, wait: Infinity, onInside: () => (play('door'), this.onPlace('slagerij')) });
        };
        this.face(ruud.x, ruud.y);
        play('tap');
        if (this.holding() === 'meat') this.give('ruud', ruud.x, ruud.y - 30, go);
        else if (this.meatIn) go();
        return true;
      }
      case 'slagerij': {
        if (this.holding() !== 'meat') return true;
        const [x, y] = this.shopDoor();
        this.face(x, y);
        play('door');
        this.onPlace('slagerij');
        return true;
      }
      case 'meatgame': {
        if (this.holding() === 'meat' || this.meatIn) return true;
        const [x, y] = this.shopDoor();
        this.face(x, y);
        play('door');
        this.onPlace('slagerij');
        return true;
      }
    }
    return false;
  }

  private butcherTarget(): { x: number; y: number; h: number } | null {
    if (!this.fd.slaughter || this.inside) return null;
    if (this.holding() === 'meat' && this.extraMeat()) return { x: this.fd.stall[0], y: this.fd.stall[1], h: STALL_H };
    if (this.holding() === 'meat') {
      const [x, y] = this.shopDoor();
      return { x, y, h: BUTCHER_H * 0.9 };
    }
    if (this.meatIn) {
      const ruud = this.def.npcs.find((n) => n.id === 'ruud');
      return ruud && !this.ruudTrip ? { x: ruud.x, y: ruud.y, h: 90 } : null;
    }
    if (this.f.meat) {
      const [x, y] = this.crateSpot();
      return { x, y, h: CRATE_H + 10 };
    }
    if (this.led) {
      const [x, y] = this.slaughterDoor();
      return { x, y, h: SLAUGHTER_H * 0.7 };
    }
    // The nearest animal of the kind the job asks for.
    const b = this.nextBeast();
    const w = b && this.nearestOf(this.herdOf(b));
    return w ? { x: w.x, y: w.y, h: BEAST_H[b] + 10 } : null;
  }

  private butcherSteps(step: (k: number, done: boolean, vars?: Record<string, string | number>) => Hud['steps'][number]): Hud['steps'] {
    const b = this.nextBeast() ?? 'cow';
    const animal = this.ft.hints[`animal-${b}`] ?? '';
    const crate = !!this.f.meat || this.inside !== null;
    const j = this.active();
    return [
      step(0, !!this.led || crate, { animal }),
      step(1, crate, { animal }),
      step(2, this.holding() === 'meat' || this.meatIn),
      step(3, false, { n: this.st.jobs[j]?.[0] ?? 0, of: (this.def.jobs[j] as FarmJob).need }),
    ];
  }

  private butcherSolids(list: Circle[]) {
    const fd = this.fd;
    if (fd.slaughter) {
      const [x, y] = fd.slaughter;
      const h = SLAUGHTER_H;
      list.push({ x: x - 0.33 * h, y: y - 0.2 * h, r: 0.13 * h }, { x: x + 0.22 * h, y: y - 0.22 * h, r: 0.22 * h }, { x: x - 0.1 * h, y: y - 0.34 * h, r: 0.15 * h });
      if (this.f.meat && this.holding() !== 'meat' && !this.meatIn) {
        const [cx, cy] = this.crateSpot();
        list.push({ x: cx, y: cy - 8, r: 20 });
      }
    }
    if (fd.butcher) {
      const [x, y] = fd.butcher;
      const h = BUTCHER_H;
      list.push({ x: x - 0.2 * h, y: y - 0.2 * h, r: 0.24 * h }, { x: x + 0.22 * h, y: y - 0.24 * h, r: 0.2 * h });
    }
  }

  private butcherBlocked(list: [number, number, number][]) {
    const fd = this.fd;
    if (fd.slaughter) list.push([fd.slaughter[0], fd.slaughter[1] - 50, 130]);
    if (fd.butcher) list.push([fd.butcher[0], fd.butcher[1] - 50, 130]);
  }

  private butcherPokes(look: (key: string, x: number, y: number, tall: number, art: string, range?: number) => void) {
    const fd = this.fd;
    if (fd.slaughter && !this.inside) look('slachthuis', fd.slaughter[0], fd.slaughter[1], SLAUGHTER_H, 'slachthuis', 90);
    if (fd.butcher && this.holding() !== 'meat') look('slagerij', fd.butcher[0], fd.butcher[1], BUTCHER_H, 'slagerij', 100);
  }

  /** A speech bubble that wraps onto more lines (the engine's bubble is one short line); its point at (x, y). */
  private drawSay(text: string, x: number, y: number) {
    const ctx = this.ctx;
    ctx.save();
    ctx.font = "600 16px 'Fredoka Variable', sans-serif";
    const lines: string[] = [];
    for (const word of text.split(' ')) {
      const last = lines[lines.length - 1];
      if (last !== undefined && ctx.measureText(`${last} ${word}`).width <= 230) lines[lines.length - 1] = `${last} ${word}`;
      else lines.push(word);
    }
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 24;
    const h = lines.length * 20 + 12;
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - h, w, h, 14);
    ctx.moveTo(x - 7, y);
    ctx.lineTo(x, y + 9);
    ctx.lineTo(x + 7, y);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(x - 6, y - 3, 12, 4);
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((l, k) => ctx.fillText(l, x, y - h + 16 + k * 20));
    ctx.restore();
  }

  /** A crate with the meat of this animal in it. (x, y) is where it stands. */
  private drawCrate(b: Beast, x: number, y: number, h: number, shadow = true, filled = Infinity) {
    const meat = MEAT[b];
    this.sprite('kist', x, y, h, { shadow });
    // The meat lies in the crate, behind its front walls (as the load in the wheelbarrow): the crate, the meat,
    // then the two front walls of the crate once more over the bottom of the meat.
    let any = false;
    meat.forEach((art, k) => k < filled && ((any = true), this.sprite(art, x + (k - (meat.length - 1) / 2) * h * 0.2, y - h * 0.4 + (k % 2) * h * 0.06, h * 0.5, { shadow: false })));
    if (!any) return;
    const ctx = this.ctx;
    const w = h; // the crate picture is square
    const top = y + h * (this.foot.get('kist') ?? 0) - h;
    const at = (fx: number, fy: number) => [x - w / 2 + fx * w, top + fy * h] as const;
    ctx.save();
    ctx.beginPath();
    // Along the top of the front rim: the left corner, the corner nearest to you, the right corner; then down.
    for (const [fx, fy] of [[0, 0.3], [0.54, 0.5], [1, 0.3], [1, 1.02], [0, 1.02]]) ctx.lineTo(...at(fx, fy));
    ctx.clip();
    this.sprite('kist', x, y, h, { shadow: false });
    ctx.restore();
  }

  private drawButcher(add: (x: number, y: number, draw: () => void) => void, seeThrough: (x: number, y: number, size: number) => number) {
    const fd = this.fd;
    const t = this.time;
    this.pigs.forEach((w) => add(w.x, w.y, () => this.sprite('varken', w.x, w.y, BEAST_H.pig * babyScale(w), { flip: !w.flip })));
    const led = this.led;
    if (led) {
      const w = led.w;
      add(w.x, w.y, () => this.sprite(BEAST_ART[led.beast], w.x, w.y - Math.abs(Math.sin(t * 9)) * 3, BEAST_H[led.beast], { flip: !w.flip }));
    }
    if (fd.slaughter) {
      const [x, y] = fd.slaughter;
      const inn = this.inside;
      const age = inn ? t - inn.t0 : 99;
      const open = !!inn && (age < WALK_IN + 0.25 || age > INSIDE - 0.3);
      add(x, y, () => this.sprite(open ? 'slachthuis-open' : 'slachthuis', x, y, SLAUGHTER_H, { alpha: seeThrough(x, y, SLAUGHTER_H), ...this.wob('slachthuis') }));
      if (inn && age < WALK_IN) {
        // Up the ramp and in through the door: in front of the building, fading into the dark doorway.
        const k = age / WALK_IN;
        const [dx, dy] = this.slaughterDoor();
        const ease = k * k * (3 - 2 * k);
        const px = inn.x + (dx - inn.x) * ease;
        const py = inn.y + (dy - inn.y) * ease;
        const alpha = k < 0.7 ? 1 : Math.max(0, 1 - (k - 0.7) / 0.3);
        add(px, y + 2, () => this.sprite(BEAST_ART[inn.beast], px, py - Math.abs(Math.sin(t * 9)) * 3, BEAST_H[inn.beast] * (1 - k * 0.15), { flip: dx > inn.x ? false : true, alpha }));
      }
      if (inn && age > WALK_IN && age < INSIDE + 1) {
        // The work inside: a little white steam from the chimney, nothing else to see.
        const ctx = this.ctx;
        add(x, y + 3, () => {
          for (let n = 0; n < 3; n++) {
            const q = ((t * 0.5 + n / 3) % 1);
            ctx.fillStyle = `rgba(255,255,255,${0.55 * (1 - q)})`;
            ellipse(ctx, x + 0.13 * SLAUGHTER_H + q * 16, y - 0.95 * SLAUGHTER_H - q * 50, 8 + q * 12, 6 + q * 9);
            ctx.fill();
          }
        });
      }
      if (inn) {
        // Lotte tells what happens inside, calmly.
        const lines = this.ft.lines[`inside-${inn.beast}`] ?? [];
        const line = lines[Math.min(lines.length - 1, Math.floor((age / (INSIDE + 1)) * lines.length))];
        const lotte = this.def.npcs.find((n) => n.id === 'lotte');
        // Drawn in front of everything near it (the steam, the roof).
        if (line && lotte) add(lotte.x, lotte.y + 400, () => this.drawSay(line, lotte.x, lotte.y - 118));
      }
      const b = this.f.meat;
      if (inn) {
        // The empty crate is put out first (while the animal goes in); every piece that comes out lands in it.
        const [cx, cy] = this.crateSpot();
        const landed = MEAT[inn.beast].filter((_, k) => age >= INSIDE + k * OUT_GAP + 0.6).length;
        const h = CRATE_H * this.pop(inn.t0 + 0.3);
        if (h > 0) add(cx, cy, () => this.drawCrate(inn.beast, cx, cy, h, true, landed));
      } else if (b && this.holding() !== 'meat' && !this.meatIn) {
        const [cx, cy] = this.crateSpot();
        add(cx, cy, () => this.drawCrate(b, cx, cy, CRATE_H));
      }
    }
    // Ruud carrying the crate into his shop (or holding it again, when you left before the end).
    const rt = this.ruudTrip;
    const meat = this.f.meat;
    const ruud = this.def.npcs.find((n) => n.id === 'ruud');
    if (ruud && meat && (rt ? tripCarry(rt) : this.meatIn)) add(ruud.x, ruud.y + 1, () => this.drawCrate(meat, ruud.x, ruud.y - 6, CRATE_H * 0.8, false));
    if (fd.butcher) {
      const [x, y] = fd.butcher;
      add(x, y, () => this.sprite('slagerij', x, y, BUTCHER_H, { alpha: seeThrough(x, y, BUTCHER_H), ...this.wob('slagerij') }));
    }
  }

  /** For the butcher's screen: the animal whose meat you carry in (by picture), or null (a round without a crate). */
  slagerijAnimal(): 'varken' | 'kip' | 'koe' | null {
    const b = this.f.meat;
    return b && (this.holding() === 'meat' || this.meatIn) ? BEAST_ART[b] : null;
  }

  /** Back from behind the counter: `done` when you sorted, counted and talked it all through. */
  slagerijDone(done: boolean) {
    const [x, y] = this.shopDoor();
    this.poked.set('slagerij', { t0: this.time, how: 'bounce' });
    // A round without a crate: nothing on the farm changes.
    if (this.holding() !== 'meat' && !this.meatIn) {
      if (done) this.cheer(x, y - 100);
      return;
    }
    const trip = this.ruudTrip;
    if (!done) {
      // Not finished: Ruud comes out again with the crate; hand it to him again later.
      if (trip) letOut(trip, 'kist');
      return;
    }
    const finish = () => {
      this.f.meat = null;
      this.cheer(x, y - 100);
      if (!this.count('butcher', x, y - 120)) this.save();
      const next = this.nextBeast();
      if (next === 'hen') this.note(this.ft.hints.nextHen ?? '');
      if (next === 'cow') this.note(this.ft.hints.nextCow ?? '');
    };
    if (!this.meatIn) return this.give('slagerij', x, y - 40, finish);
    // Ruud had it: the meat stays in his shop, and he comes out again with empty hands.
    this.meatIn = false;
    if (trip) letOut(trip, null);
    finish();
  }

  override start() {
    super.start();
    void bubbles;
  }
}

/** A baby is drawn small, and grows to full size as it grows up. */
function babyScale(w: Walker): number {
  return w.baby ? 0.5 + 0.3 * Math.min(1, w.baby.age / GROW_UP) : 1;
}

function isDoneFarm(job: FarmJob, done: number[]) {
  return done[0] >= job.need;
}
