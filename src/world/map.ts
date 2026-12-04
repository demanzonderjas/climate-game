import type { Strings } from '../i18n';
import type { Room } from './rooms';

// Everything that is placed on Kanjereiland. Positions are in world units
// (1 unit = 1 CSS pixel at zoom 1). Texts live in the language files.

export type BinId = keyof Strings['sorting']['bins'];
export type ItemId = keyof Strings['sorting']['items'];
export type AnimalId = keyof Strings['world']['animals'];
export type NpcId = keyof Strings['world']['npc'];
type Point = [number, number];

export const WORLD = { w: 1900, h: 1500 };
export const START = { x: 980, y: 905 };

/** Outline of the beach; the grass is the same shape, a bit smaller. */
export const SAND: Point[] = [
  [260, 330], [520, 190], [900, 150], [1300, 170], [1600, 300], [1760, 560], [1750, 880],
  [1600, 1130], [1280, 1290], [900, 1330], [540, 1290], [280, 1130], [150, 860], [140, 560],
];
export const GRASS: Point[] = SAND.map(([x, y]) => [950 + (x - 950) * 0.9, 720 + (y - 750) * 0.86]);

export const POND = { x: 930, y: 650, rx: 140, ry: 90 };
export const HILL = { x: 1500, y: 880, rx: 200, ry: 150 };
export const FOREST = { x: 1350, y: 450, rx: 270, ry: 200 };
export const PIER = { x: 870, y: 1280, w: 60, h: 160 };
export const BOAT = { x: 990, y: 1420 };

export const PATHS: Point[][] = [
  [[560, 470], [470, 620], [480, 800], [700, 950], [980, 910], [1250, 890], [1430, 870]],
  [[980, 910], [1110, 780], [1170, 620], [1270, 470]],
  [[900, 930], [900, 1120], [900, 1300]],
];

export const BINS: { id: BinId; x: number; y: number }[] = [
  { id: 'gft', x: 560, y: 1040 },
  { id: 'paper', x: 650, y: 1040 },
  { id: 'pmd', x: 740, y: 1040 },
  { id: 'rest', x: 830, y: 1040 },
];

export const LITTER: { id: string; item: ItemId; bin: BinId; x: number; y: number }[] = [
  { id: 'l1', item: 'banana', bin: 'gft', x: 600, y: 1225 },
  { id: 'l2', item: 'bottle', bin: 'pmd', x: 770, y: 1255 },
  { id: 'l3', item: 'can', bin: 'pmd', x: 1010, y: 1260 },
  { id: 'l4', item: 'newspaper', bin: 'paper', x: 1150, y: 1245 },
  { id: 'l5', item: 'balloon', bin: 'rest', x: 1320, y: 1205 },
  { id: 'l6', item: 'juice', bin: 'pmd', x: 440, y: 1160 },
  { id: 'l7', item: 'apple', bin: 'gft', x: 760, y: 800 },
  { id: 'l8', item: 'box', bin: 'paper', x: 1085, y: 540 },
  { id: 'l9', item: 'envelope', bin: 'paper', x: 430, y: 570 },
  { id: 'l10', item: 'mug', bin: 'rest', x: 850, y: 300 },
  { id: 'l11', item: 'eggshell', bin: 'gft', x: 1600, y: 700 },
  // Nearest to where you start, and within sight of its bin: the first thing you sort.
  { id: 'l12', item: 'toothbrush', bin: 'rest', x: 945, y: 990 },
];

/**
 * Bare places in the forest where a tree can be planted. Two rows, far enough apart
 * that a grown tree never hides the planting place behind it.
 */
export const SPOTS: Point[] = [
  [1170, 345], [1275, 335], [1380, 352], [1485, 340], [1192, 486], [1330, 492], [1435, 478], [1540, 488],
];
export const NURSERY = { x: 1250, y: 670 };
/** Where the watering can stands, on the edge of the pond, until you fill it. */
export const CAN = { x: POND.x + POND.rx + 24, y: POND.y + 14 };
/** The place in the pond, near the can, where you fill it: a circle on the water shows it. */
export const FILL = { x: POND.x + POND.rx - 44, y: POND.y + 6 };

/** Building places for windmills on the hill. */
export const MILLS: Point[] = [[1420, 810], [1560, 860], [1450, 960]];
/**
 * The workshop at the foot of the hill. Inside, a puzzle earns a windmill kit,
 * which is then carried to a building place.
 */
export const SHED = { x: 1215, y: 838 };
/** The big switch next to the factory. */
export const LEVER = { x: 688, y: 452 };

export const FACTORY = { x: 560, y: 400 };
export const HOUSES: Point[] = [[320, 700], [650, 705], [300, 910]];
/** Every house has a game inside (see House.tsx): a word search, a picture quiz, and true or not true. */
export const HOUSE_ROOMS: Room[] = [{ game: 'search' }, { game: 'quiz' }, { game: 'tf' }];

export const TREES: { x: number; y: number; art: 'tree' | 'g-pine' }[] = [
  { x: 482, y: 1150, art: 'tree' },
  { x: 805, y: 545, art: 'tree' },
  { x: 1030, y: 310, art: 'g-pine' },
  { x: 700, y: 300, art: 'tree' },
  { x: 1100, y: 1100, art: 'tree' },
  { x: 410, y: 1020, art: 'tree' },
  { x: 1340, y: 1050, art: 'g-pine' },
  { x: 1110, y: 280, art: 'g-pine' },
  { x: 1570, y: 620, art: 'g-pine' },
  { x: 290, y: 480, art: 'tree' },
];
export const STUMPS: Point[] = [[1105, 390], [1590, 470], [1420, 610], [1510, 600], [1340, 625]];

/**
 * Flowers that come up by themselves once the island is at least `at` percent healthy.
 * Before that the only flowers are the ones the player buys and plants.
 */
export const FLOWERS: { art: string; x: number; y: number; at: number }[] = [
  { art: 'g-mushroom', x: 1290, y: 570, at: 50 },
  { art: 'g-sunflower', x: 1260, y: 965, at: 56 },
  { art: 'g-wheat', x: 620, y: 480, at: 62 },
  { art: 'g-blossom', x: 1120, y: 1160, at: 68 },
  { art: 'g-tulip', x: 870, y: 420, at: 74 },
  { art: 'g-mushroom', x: 1500, y: 640, at: 80 },
  { art: 'g-daisy', x: 1000, y: 1080, at: 86 },
  { art: 'g-sunflower', x: 460, y: 520, at: 92 },
];

/** Animals return when the island is at least `at` percent healthy. */
export const ANIMALS: { id: AnimalId; art: string; x: number; y: number; at: number; fly?: boolean }[] = [
  { id: 'butterfly', art: 'g-butterfly', x: 1020, y: 800, at: 6, fly: true },
  { id: 'ladybug', art: 'g-ladybug', x: 500, y: 960, at: 14 },
  { id: 'duck', art: 'g-duck', x: 930, y: 712, at: 22 },
  { id: 'bee', art: 'bee', x: 660, y: 900, at: 30, fly: true },
  { id: 'frog', art: 'g-frog', x: 775, y: 735, at: 40 },
  { id: 'rabbit', art: 'g-rabbit', x: 1350, y: 760, at: 50 },
  { id: 'bird', art: 'g-bird', x: 1060, y: 400, at: 60, fly: true },
  { id: 'squirrel', art: 'g-squirrel', x: 1350, y: 540, at: 72 },
  { id: 'hedgehog', art: 'g-hedgehog', x: 1180, y: 1090, at: 84 },
];

export const NPCS: { id: NpcId; x: number; y: number }[] = [
  { id: 'oma', x: 850, y: 830 },
  { id: 'sam', x: 1100, y: 468 },
];

/**
 * Oma Tine's shop: she stands behind the counter. It is on the little square by the pond,
 * right where the player starts, so it is the first thing a child sees.
 */
export const SHOP = { x: 850, y: 852 };
/**
 * Flower seeds for sale; the player plants them wherever they like. The shop starts small and grows
 * job by job: with `isle` the shop only sells it once the boat may sail to that island (its place in
 * the row: 1 is the first after Kanjereiland), and with `after` only once that many jobs on that
 * island are finished (on Kanjereiland: litter, trees, wind, factory). Oma says so when it happens.
 */
export const SEEDS: { art: keyof Strings['world']['shop']['seeds']; price: number; isle?: number; after?: number }[] = [
  // Kanjereiland: two flowers to start with, more for every job.
  { art: 'g-sunflower', price: 2 },
  { art: 'g-tulip', price: 2 },
  { art: 'g-daisy', price: 2, after: 1 },
  { art: 'g-forgetmenot', price: 2, after: 1 },
  { art: 'g-strawberry', price: 3, after: 2 },
  { art: 'g-blossom', price: 3, after: 2 },
  { art: 'g-marigold', price: 3, after: 3 },
  // Every island further along sells grander things, so they cost more: the points pile up as you go.
  // Stadseiland: plants for a balcony and a city garden.
  { art: 'g-flowerbox', price: 4, isle: 1 },
  { art: 'g-tomato', price: 4, isle: 1, after: 2 },
  { art: 'g-basil', price: 4, isle: 1, after: 4 },
  { art: 'g-pepper', price: 5, isle: 1, after: 6 },
  // Boereneiland: from the field.
  { art: 'g-corn', price: 5, isle: 2 },
  { art: 'g-poppy', price: 5, isle: 2, after: 2 },
  { art: 'g-potato', price: 5, isle: 2, after: 5 },
  { art: 'g-bean', price: 6, isle: 2, after: 8 },
  // IJseiland: plants that like the cold.
  { art: 'g-snowdrop', price: 6, isle: 3 },
  { art: 'g-arcticpoppy', price: 6, isle: 3, after: 3 },
  { art: 'g-snowpine', price: 7, isle: 3, after: 6 },
  // Waterland: plants of wet land.
  { art: 'g-reed', price: 7, isle: 4 },
  { art: 'g-iris', price: 7, isle: 4, after: 2 },
  { art: 'g-kingcup', price: 7, isle: 4, after: 4 },
  { art: 'g-fritillary', price: 8, isle: 4, after: 6 },
  { art: 'g-willow', price: 8, isle: 4, after: 8 },
  // Koraalzee: from a warm beach.
  { art: 'g-palm', price: 9, isle: 5 },
  { art: 'g-hibiscus', price: 8, isle: 5, after: 1 },
  { art: 'g-mangrove', price: 9, isle: 5, after: 3 },
  { art: 'g-birdofparadise', price: 9, isle: 5, after: 4 },
];
/**
 * Where Oma's shop looks and sells differently. On an island where not everything works, the shop
 * only sells the flowers and clothes in `only` (colours are fine anywhere), and its surprise package
 * (`surprise: 'cold'`) only the plants that grow there: the island's own. `art` is the stall's picture, measured like `winkel`:
 * where its posts stand (`base`), the middle of its sign board (`sign`), and the opening Oma shows
 * through, from under the awning (`open`) to the counter (`counter`); all in pixels of the 480 picture.
 * `oma`: what Oma wears there (a look in LOOKS, draw.ts).
 * Islands not listed (by their place in the row) have the ordinary shop.
 */
export type ShopLook = { art: string; base: number; sign: number; open: number; counter: number; oma?: 'omaWarm' };
export const STALL: ShopLook = { art: 'winkel', base: 471, sign: 47, open: 200, counter: 345 };
export const SHOPS: Record<number, { look: ShopLook; only?: string[]; surprise?: 'cold' }> = {
  // IJseiland: only plants that stand the cold, and warm clothes.
  3: {
    look: { art: 'winkel-ijs', base: 473, sign: 60, open: 190, counter: 345, oma: 'omaWarm' },
    // The woolly hat and coat are lent there by Oma (LENT in looks.ts), so she sells the other warm things.
    only: ['g-snowdrop', 'g-arcticpoppy', 'g-snowpine', 'top-hoodie', 'bottom-overalls', 'bottom-wellies'],
    // Its surprise package only holds the tundra's own plants (SURPRISE) and the warm things above.
    surprise: 'cold',
  },
};
/** The cold islands, by their place in the row: there the kid only wears winter clothes (WINTER in looks.ts). */
export const COLD = new Set([3]);
/** Does the shop on island `here` sell this (a seed's or clothes' id)? Colours sell everywhere. */
export const sellsHere = (here: number, id: string, colour = false) => colour || !SHOPS[here]?.only || SHOPS[here].only!.includes(id);

/**
 * The surprise package: mostly a special plant that is not for sale on its own, now and then a piece
 * of clothing worth at most the package's price plus `clothesOver` points.
 * Every island has its own special plants (`isles`, by its place in the row): the package holds the
 * plants of every island the boat may sail to, and leans to the ones of the island you buy it on.
 */
type SurprisePlant = keyof Strings['world']['shop']['surprise']['plants'];
const SURPRISE_ISLES: SurprisePlant[][] = [
  // Kanjereiland: from the meadow and the vegetable garden.
  ['g-mushroom', 'g-wheat', 'g-pumpkin', 'g-clover', 'g-cornflower'],
  // Stadseiland: what grows between the paving stones and on a balcony.
  ['g-hollyhock', 'g-dandelion', 'g-nasturtium'],
  // Boereneiland: from the field and the kitchen garden.
  ['g-carrot', 'g-cabbage', 'g-lupine'],
  // IJseiland: plants of the tundra.
  ['g-cottongrass', 'g-cloudberry', 'g-crowberry'],
  // Waterland: by the ditch.
  ['g-cattail', 'g-meadowsweet', 'g-buttercup'],
  // Koraalzee: from a warm garden by the beach.
  ['g-pineapple', 'g-banana', 'g-aloe'],
];
export const SURPRISE: { price: number; step: number; isles: SurprisePlant[][]; plants: SurprisePlant[]; clothesOver: number; here: number } = {
  price: 3,
  /** The package costs this much more for every island the boat may sail to. */
  step: 2,
  isles: SURPRISE_ISLES,
  /** Every special plant there is, for the Doeboek and for loading the pictures. */
  plants: SURPRISE_ISLES.flat(),
  clothesOver: 1,
  /** How likely a plant comes from the island you buy the package on (when it has any left to find). */
  here: 0.6,
};
/** What the surprise package costs once the boat may sail as far as island `reached` (0 is Kanjereiland). */
export const surprisePrice = (reached: number) => SURPRISE.price + SURPRISE.step * reached;
/** The special plants that can come out of a package once the boat may sail as far as island `reached`. */
export const surprisePlants = (reached: number) => SURPRISE.isles.slice(0, reached + 1).flat();

/** Climate points you earn for each good deed. */
export const POINTS = { litter: 1, tree: 2, mill: 5, factory: 10, animal: 1, house: 3, houseAgain: 1 };

/** How much each good deed heals the island; adds up to 100. */
export const HEAL = { litter: 2, tree: 3, mill: 8, factory: 28 };
