import type { P } from '../geo';
import { by, s, sp, W_DIKE } from './spread';
import type { WaterThing } from './kit';

// Where everything of this layer stands, and what it needs: plain data, no engine (scripts/check-isles.ts reads it too).
// Job 5 of docs/waterland-plan.md: look after the dike: five weak spots, the sheep, building the dike in cross-section.
//
// The dike itself is the island's (`water.dike`): its crest runs along y ≈ 1245 (plan units: ./spread.ts), 26 wide on each side. This layer
// uses its east half, from the path over it (x = 1400) to x ≈ 2400. The sheep pen stands north of the canal, by
// Jet's dike watch house; the little drawbridge at x ≈ 2112 is the way up onto the dike, and the clay heap
// stands on the dike right beside it.

/** How many things the job counts: five weak spots closed, the sheep on the dike, the low stretch built. */
export const DIKE_NEED = 7;

/** The five kinds of weak spot, in the order of Jet's list. */
export const DIKE_KINDS = ['mole', 'crack', 'wet', 'bare', 'hole'] as const;
export type DikeKind = (typeof DIKE_KINDS)[number];
/** Where each weak spot is on the dike: on the crest and on both slopes, spread out so you have to walk the dike. */
export const DIKE_SPOTS: { kind: DikeKind; at: P }[] = [
  { kind: 'mole', at: [s(1530), W_DIKE - 9] },
  { kind: 'crack', at: [s(1640), W_DIKE + 9] },
  { kind: 'wet', at: [s(1962), W_DIKE - 13] },
  { kind: 'bare', at: [s(2222), W_DIKE + 9] },
  { kind: 'hole', at: [s(2345), W_DIKE - 3] },
];

/**
 * The heap of clay to take from: on the dike's north slope, just east of where the little bridge comes up. (It
 * takes no room in the check: the bank between the canal and the dike is narrow. The layer keeps you from
 * walking through it.)
 */
export const DIKE_CLAY: P = [s(2112) + 54, W_DIKE - 23];
/**
 * The sheep pen, north of the canal and west of the dike watch house: a fence around this box, with its gate in
 * the east side (from `gate` down to `gate + gateH`). The flock waits in it until you let it out; from the gate
 * the way to the little bridge runs between the storm bell and the sandbags of the storm drill.
 */
const PEN = sp(1905, 990);
export const DIKE_PEN = { x: PEN[0], y: PEN[1], w: 105, h: 58, gate: PEN[1] + 8, gateH: 34 };
/** Where the sheep stand in the pen. */
export const DIKE_FLOCK: P[] = [by(PEN, 27, 26), by(PEN, 59, 18), by(PEN, 81, 38), by(PEN, 41, 48)];
/** Where the flock has to get to: up on the dike, a little west of the little bridge. And how near counts. */
export const DIKE_MEADOW: P = [s(2040), W_DIKE - 1];
export const DIKE_MEADOW_NEAR = 70;
/** Where the sheep graze afterwards: along the crest (each wanders a little around its own place). */
export const DIKE_GRAZE: P[] = [[s(1600), W_DIKE - 7], [s(1880), W_DIKE + 5], [s(2060), W_DIKE - 5], [s(2290), W_DIKE + 5]];

/**
 * The low stretch of the dike: from `x0` to `x1` its crest lies lower, and a very high river comes over it
 * (the island's basin `dijkgat`, north of it). `at` is where you stand to build it up.
 */
export const DIKE_LOW = { x0: s(1700), x1: s(1860), at: [s(1780), W_DIKE - 1] as P };

/** The pictures this layer uses: the engine loads them, the check makes sure they exist. */
export const DIKE_ART: string[] = ['schaap', 'kleihoop', 'kleikluit', 'molshoop', 'dijklijst', 'dijkbouw', 'dijkzand', 'dijkgras', 'shovel'];

/** What stands where (checked: on land, out of the water, not inside something else, reachable from the pier). */
export const DIKE_THINGS: WaterThing[] = [
  { n: 'dike clay heap', at: DIKE_CLAY, r: 0, tall: 56, kind: 'touch' },
  { n: 'dike sheep pen', at: [DIKE_PEN.x + DIKE_PEN.w / 2, DIKE_PEN.y + DIKE_PEN.h - 8], r: 44, tall: 40, kind: 'solid' },
  ...DIKE_SPOTS.map((s): WaterThing => ({ n: `dike weak spot ${s.kind}`, at: s.at, r: 0, tall: 20, kind: 'touch' })),
  { n: 'dike low stretch', at: DIKE_LOW.at, r: 0, tall: 30, kind: 'touch' },
  { n: 'dike meadow', at: DIKE_MEADOW, r: 0, tall: 30, kind: 'touch' },
];
