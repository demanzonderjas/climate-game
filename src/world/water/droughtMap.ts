import type { P } from '../geo';
import type { WaterThing } from './kit';

// Where everything of this layer stands, and what it needs: plain data, no engine (scripts/check-isles.ts reads it too).
// Job 9 of docs/waterland-plan.md: a dry summer: the weirs, the wet marsh, the water tank sums.

/**
 * A weir in one of the polder's small ditches (never in a waterway of the punt). `at` is its middle, in the
 * water; `tall`: the ditch runs north-south there, so the weir lies across it from west to east. `wheel` is
 * the hand wheel on its post on the bank, where you stand to set it. `back` is how far up the ditch the water
 * that the weir holds back is drawn: the water runs towards the punt's waterways, so `back` lies the other way.
 */
export type DroughtWeir = { at: P; tall: boolean; wheel: P; back: P };
export const DROUGHT_WEIRS: DroughtWeir[] = [
  // In the north ditch (y = 640), its wheel on the grass north of it. The water runs east, to the Poldervaart.
  { at: [800, 640], tall: false, wheel: [824, 608], back: [634, 640] },
  // In the ditch between the two fields (y = 900), west of the plank, its wheel on the edge of the north field.
  { at: [716, 900], tall: false, wheel: [740, 868], back: [634, 900] },
  // In the west ditch (x = 620), beside the south field, its wheel on the edge of that field. The water runs south, to the dike canal.
  { at: [620, 1076], tall: true, wheel: [652, 1076], back: [620, 914] },
];
export const DROUGHT_WHEEL_H = 56;

/** The bed of young reeds at the edge of the marsh, by the end of the path: you take the reeds to plant from here. */
export const DROUGHT_BED: P = [2246, 722];
export const DROUGHT_BED_H = 62;
/** Where the reeds go, around the marsh's pond (which is at (2200, 520)). */
export const DROUGHT_REEDS: P[] = [
  [2006, 598],
  [2096, 644],
  [2190, 618],
  [2130, 420],
  [2290, 424],
];
export const DROUGHT_REED_H = 84;

/**
 * The marsh's drain: a little trench from the pond to the pool at the end of the Moerasvaart, where the marsh's
 * water runs away. `gate` is the board that closes it (you stand there), `line` the trench as it is drawn.
 */
export const DROUGHT_DRAIN: { gate: P; line: P[] } = {
  gate: [2340, 606],
  line: [[2296, 574], [2340, 596], [2386, 624]],
};
export const DROUGHT_GATE_H = 40;

/** The village's drinking water tank, at Sami's weather station (west of Sami): the water tank sums are here. */
export const DROUGHT_TANK: P = [636, 462];
export const DROUGHT_TANK_H = 128;
export const DROUGHT_TANK_R = 30;

/** How many rounds the weir puzzle has (one for each weir in the polder) and how many days the water tank sums. */
export const DROUGHT_ROUNDS = DROUGHT_WEIRS.length;
export const DROUGHT_DAYS = 2;

/**
 * How many things the job counts: each weir set, each reed planted, the drain closed, and each day of the water
 * tank sums (src/world/isles/water.ts takes it from here).
 */
export const DROUGHT_NEED = DROUGHT_WEIRS.length + DROUGHT_REEDS.length + 1 + DROUGHT_DAYS;

/** The pictures this layer uses: the engine loads them, the check makes sure they exist. */
export const DROUGHT_ART: string[] = [
  // In the world.
  'riet', 'handwiel', 'rietbed', 'watertank',
  // On the weirs screen: what grows on the three fields.
  'g-corn', 'g-wheat', 'veld-sla',
  // On the water tank sums screen.
  'liter-douche', 'liter-bad', 'liter-wc', 'liter-poetsen-kraan', 'liter-poetsen-beker', 'liter-tuinslang', 'liter-drinken', 'liter-was', 'liter-afwas', 'liter-emmer', 'regenton',
];

/** What stands where (checked: on land, out of the water, not inside something else, reachable from the pier). */
export const DROUGHT_THINGS: WaterThing[] = [
  ...DROUGHT_WEIRS.map((w, i): WaterThing => ({ n: `drought-wheel-${i}`, at: w.wheel, r: 7, tall: DROUGHT_WHEEL_H, kind: 'touch' })),
  { n: 'drought-bed', at: DROUGHT_BED, r: 20, tall: DROUGHT_BED_H, kind: 'solid' },
  ...DROUGHT_REEDS.map((at, i): WaterThing => ({ n: `drought-reed-${i}`, at, r: 0, tall: DROUGHT_REED_H, kind: 'touch' })),
  { n: 'drought-gate', at: DROUGHT_DRAIN.gate, r: 0, tall: DROUGHT_GATE_H, kind: 'touch' },
  { n: 'drought-tank', at: DROUGHT_TANK, r: DROUGHT_TANK_R, tall: DROUGHT_TANK_H, kind: 'solid' },
];
