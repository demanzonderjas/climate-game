import type { P } from '../geo';
import { by, sp } from './spread';
import type { WaterThing } from './kit';

// Where everything of this layer stands, and what it needs: plain data, no engine (scripts/check-isles.ts reads it too).
// Job 4 of docs/waterland-plan.md: catch the rain: the gutter run, rain barrels, the sedum roof, watering from what you saved.

/** How many things the job counts: three houses with a barrel, the green roof, the watering in the dry spell. */
export const RAIN_NEED = 5;

/** The three houses whose roof water ran into the drain: huis-a, huis-c, huis-b (the order of the gardens too). */
export const RAIN_HOUSES: P[] = [sp(1210, 840), sp(1860, 830), sp(1610, 1105)];

/**
 * The rain barrel of each house (same order): at the far corner of its right-hand wall, under the low end of
 * the roof, clear of the garden. Until the gutter is laid the downpipe ends in a drain here.
 */
export const RAIN_BARRELS: P[] = [by(RAIN_HOUSES[0], 98, -52), by(RAIN_HOUSES[1], 104, -28), by(RAIN_HOUSES[2], 98, -37)];
/** Where the downpipe leaves the roof of each house: the low corner of the roof above the barrel. */
export const RAIN_EAVES: P[] = [by(RAIN_HOUSES[0], 75, -106), by(RAIN_HOUSES[1], 85, -94), by(RAIN_HOUSES[2], 82, -69)];
/** How tall a barrel is drawn. */
export const RAIN_BARREL_H = 54;

/** The bike shed, north-west of the school: its roof gets the sedum mats. */
export const RAIN_SHED: P = sp(1494, 770);
/** How tall the shed is drawn, and how much room it takes. */
export const RAIN_SHED_H = 118;
export const RAIN_SHED_R = 40;

/** The stack of sedum mats, along the path to the dunes. */
export const RAIN_MATS: P = sp(1456, 612);
/** How many mats the roof takes. */
export const RAIN_MAT_COUNT = 3;
export const RAIN_MAT_H = 34;

/** The pictures this layer uses: the engine loads them, the check makes sure they exist. */
export const RAIN_ART: string[] = ['regenton', 'watering-can', 'fietsenstalling', 'fietsenstalling-groen', 'sedummat', 'gootmuur', 'gootraam', 'g-daisy', 'g-poppy', 'g-cornflower'];

/** What stands where (checked: on land, out of the water, not inside something else, reachable from the pier). */
export const RAIN_THINGS: WaterThing[] = [
  { n: 'rain shed', at: RAIN_SHED, r: RAIN_SHED_R, tall: 96, kind: 'solid' },
  { n: 'rain mats', at: RAIN_MATS, r: 16, tall: 50, kind: 'touch' },
  ...RAIN_BARRELS.map((at, i): WaterThing => ({ n: `rain barrel ${i}`, at, r: 12, tall: RAIN_BARREL_H, kind: 'touch' })),
];
