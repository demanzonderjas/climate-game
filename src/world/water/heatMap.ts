import type { P } from '../geo';
import { by, sp, W_SQUARE } from './spread';
import type { WaterThing } from './kit';

// Where everything of this job stands (the numbers in plan units: ./spread.ts), and what it needs: plain data, no engine (scripts/check-isles.ts reads it too).
// Job 8 of docs/waterland-plan.md: a hot day: the heat goggles and the heat map, shade trees, the shade sail, opa Koos's cool day.
//
//     Sami's weather station: the stand with the heat goggles (800, 512)
//
//                 the playground behind the school: the slide,      the old tree (1690, 600): "under a tree"
//                 the four posts of the shade sail, a water bowl                 the marsh pond (2200, 520): "the pond"
//           the bike shed (rain): "the green roof"    school    huis-c: "a dark roof"
//
//     the square: its middle       ●   ●   ●      three shade trees north of the street to the school
//     ═══════════ the street from the square past the school (the school route) ════════════
//                 the map board                ●   ●   two south of it, and the cart with the young trees
//     opa Koos: a bowl for his cat
//
// The plan put the playground south-east of the school, but the pour test, a garden and a rain barrel stand
// there now, and a sail there would hang over the street. Behind the school there is room, next to the old tree.

/** How many things the job counts: six places measured, the heat map, five shade trees, the shade sail, opa Koos's day. */
export const HEAT_PLACE_COUNT = 6;
export const HEAT_TREE_COUNT = 5;
export const HEAT_NEED = HEAT_PLACE_COUNT + 1 + HEAT_TREE_COUNT + 1 + 1;

/** The stand at Sami's weather station where the heat goggles hang. */
export const HEAT_STAND: P = sp(800, 512);
export const HEAT_STAND_H = 66;

/** The six places to measure, in the order of the job. */
export type HeatPlaceId = 'square' | 'tree' | 'pond' | 'dark' | 'green' | 'slide';
export const HEAT_PLACE_IDS: HeatPlaceId[] = ['square', 'tree', 'pond', 'dark', 'green', 'slide'];

/** The old tree north of the school (a prop of src/world/isles/water.ts), and huis-c with its dark roof. */
export const HEAT_OLD_TREE: P = sp(1690, 600);
export const HEAT_DARK_HOUSE: P = sp(1860, 830);

/** The playground, behind the school: its tiles as an oval, the slide, and the four posts of the shade sail (back left, back right, front left, front right). */
export const HEAT_SLIDE: P = sp(1556, 626);
export const HEAT_PLAYGROUND = { x: HEAT_SLIDE[0], y: HEAT_SLIDE[1] - 6, rx: 76, ry: 46 };
export const HEAT_SLIDE_H = 84;
export const HEAT_POSTS: P[] = [by(HEAT_SLIDE, -56, -36), by(HEAT_SLIDE, 54, -38), by(HEAT_SLIDE, -60, 32), by(HEAT_SLIDE, 58, 30)];
export const HEAT_POST_H = 118;

/**
 * Where you stand to measure a place (`at`), and where its reading hangs (`tag`, and how high above the ground).
 * The green roof is the bike shed of the rain job (RAIN_SHED in ./rainMap.ts): the engine fills that one in.
 */
export const HEAT_SPOTS: Record<Exclude<HeatPlaceId, 'green'>, { at: P; tag: P; up: number }> = {
  // The middle of the square: bare stone all around. (A mark on the paving: nothing stands there.)
  square: { at: [W_SQUARE.x, W_SQUARE.y + 4], tag: [W_SQUARE.x, W_SQUARE.y + 4], up: 30 },
  tree: { at: by(HEAT_OLD_TREE, 0, 42), tag: by(HEAT_OLD_TREE, 0, 42), up: 30 },
  // The west end of the pond's south bank.
  pond: { at: sp(2136, 600), tag: sp(2150, 566), up: 20 },
  // By the front corner of huis-c, clear of its garden (the flowers there would hide the ring); the reading hangs at its roof.
  dark: { at: by(HEAT_DARK_HOUSE, -84, 36), tag: HEAT_DARK_HOUSE, up: 168 },
  slide: { at: by(HEAT_SLIDE, 0, 24), tag: HEAT_SLIDE, up: HEAT_SLIDE_H },
};

/** What each place reads on a hot day, in degrees. The shed's roof reads `greenRoof` once it is green, else as dark as the other. */
export const HEAT_READS = { square: 47, tree: 27, pond: 22, dark: 65, greenRoof: 35, slide: 58, slideShade: 31 };

/** The legend: five colours, each up to and including `to` degrees (the last one has no end). */
export const HEAT_BANDS: { id: string; colour: string; to: number }[] = [
  { id: 'blue', colour: '#3f7fe8', to: 24 },
  { id: 'green', colour: '#46bf6a', to: 32 },
  { id: 'yellow', colour: '#ffd23f', to: 40 },
  { id: 'orange', colour: '#ff9838', to: 50 },
  { id: 'red', colour: '#e8483f', to: 999 },
];
/** Which colour of the legend a reading falls in (its place in HEAT_BANDS). */
export const heatBand = (deg: number): number => HEAT_BANDS.findIndex((b) => deg <= b.to);

/** The colours of the goggles: the legend's five, each at the middle of its part of the scale. */
const HEAT_SCALE: [number, [number, number, number]][] = (
  [[20, HEAT_BANDS[0].colour], [28, HEAT_BANDS[1].colour], [36, HEAT_BANDS[2].colour], [45, HEAT_BANDS[3].colour], [56, HEAT_BANDS[4].colour]] as [number, string][]
).map(([deg, hex]) => [deg, [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]]);
/** The colour of a temperature (red, green, blue), gliding from one colour of the legend to the next. */
export function heatRgb(deg: number): [number, number, number] {
  if (deg <= HEAT_SCALE[0][0]) return HEAT_SCALE[0][1];
  for (let i = 1; i < HEAT_SCALE.length; i++) {
    const [d1, c1] = HEAT_SCALE[i];
    if (deg > d1) continue;
    const [d0, c0] = HEAT_SCALE[i - 1];
    const q = (deg - d0) / (d1 - d0);
    return [c0[0] + (c1[0] - c0[0]) * q, c0[1] + (c1[1] - c0[1]) * q, c0[2] + (c1[2] - c0[2]) * q];
  }
  return HEAT_SCALE[HEAT_SCALE.length - 1][1];
}

/** The cart with the young trees, the rolled-up shade sail and the water bowls: south of the street, past the school. */
export const HEAT_CART: P = sp(1752, 1078);
export const HEAT_CART_H = 78;

/** The five places for a shade tree, along the street from the square past the school. */
export const HEAT_TREES: P[] = [
  sp(1528, 917),
  sp(1588, 916),
  sp(1648, 917),
  sp(1700, 1020),
  sp(1760, 1020),
];
/** How tall a planted shade tree stands (a young tree: smaller than the old ones). */
export const HEAT_TREE_H = 98;

/** The board with the heat map, on the edge of the square where the street to the school begins. */
export const HEAT_BOARD: P = sp(1520, 1026);
export const HEAT_BOARD_H = 88;

/** Where the water bowls go: by opa Koos's bench (for his cat), by the school yard, and between the playground and the old tree. */
/** Opa Koos on his bench (his npc in src/world/isles/water.ts). */
const KOOS: P = sp(1300, 1098);
export const HEAT_BOWLS: P[] = [
  by(KOOS, -28, 30),
  sp(1580, 872),
  by(HEAT_SLIDE, 82, 14),
];
export const HEAT_BOWL_H = 30;

/** Opa Koos's cat, and the sparrows of the square: where they live. */
export const HEAT_CAT: P = by(KOOS, -50, 38);
export const HEAT_SPARROWS: P[] = [sp(1436, 946), sp(1560, 990), sp(1668, 968)];
/** The school children: where they play when it is not hot. */
export const HEAT_KIDS: P[] = [sp(1616, 886), sp(1668, 878), by(HEAT_SLIDE, -32, 20), by(HEAT_SLIDE, 36, 14)];

/** The pictures this job uses: the engine loads them, the check makes sure they exist. */
export const HEAT_ART: string[] = [
  'hittebril', 'brilrek', 'boomkar', 'jonge-boom', 'schaduwdoek', 'drinkbak', 'glijbaan', 'hittekaartbord', 'thermometer', 'kat', 'mus',
  // On the heat map (HeatMapScreen.tsx) and in opa Koos's day (HeatDay.tsx).
  'tree', 'huis-c', 'fietsenstalling', 'fietsenstalling-groen',
  'dag-wandelen', 'dag-gordijnen', 'dag-rusten', 'watering-can', 'dag-raam', 'dag-glas',
];

/** What stands where (checked: on land, out of the water, not inside something else, reachable from the pier). */
export const HEAT_THINGS: WaterThing[] = [
  { n: 'heat goggles stand', at: HEAT_STAND, r: 12, tall: HEAT_STAND_H, kind: 'touch' },
  { n: 'heat tree cart', at: HEAT_CART, r: 22, tall: HEAT_CART_H, kind: 'solid' },
  { n: 'heat map board', at: HEAT_BOARD, r: 14, tall: HEAT_BOARD_H, kind: 'touch' },
  { n: 'heat slide', at: HEAT_SLIDE, r: 20, tall: HEAT_SLIDE_H, kind: 'solid' },
  ...HEAT_TREES.map((at, i): WaterThing => ({ n: `heat shade tree ${i + 1}`, at, r: 12, tall: HEAT_TREE_H, kind: 'solid' })),
  ...HEAT_BOWLS.map((at, i): WaterThing => ({ n: `heat water bowl ${i + 1}`, at, r: 0, tall: HEAT_BOWL_H, kind: 'touch' })),
  { n: 'heat spot under the tree', at: HEAT_SPOTS.tree.at, r: 0, tall: 30, kind: 'touch' },
  { n: 'heat spot by the pond', at: HEAT_SPOTS.pond.at, r: 0, tall: 30, kind: 'touch' },
];
