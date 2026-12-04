import type { P } from '../geo';
import { by, s, sp, W_RIVER } from './spread';
import type { WaterThing } from './kit';

// Where everything of this layer stands, and what it needs: plain data, no engine (scripts/check-isles.ts reads it too).
// Job 6 of docs/waterland-plan.md: room for the river: the sand table, the side channel, the sheep to the mound, the inlet.
//
// All of it lies in the floodplain, between the dike (its crest along y≈1245) and the river (y≈1490), in plan units (./spread.ts):
//
//     ═════════════════════ the dike ═══════════════════ path ════════════
//      the mound                                           ║   sand table
//      (640, 1345)      ╭──────── the side channel ──────╮ ║
//                    outlet        the sheep           inlet gate, the spade
//     ≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈ the river (it flows west) ≈≈ bridge ≈≈≈≈≈≈≈≈≈

/** How many things the job counts: the sand table, eight stretches of channel, the sheep, the inlet. */
export const RIVER_NEED = 11;

/** The water board's sand table, east of the path, at the foot of the dike. */
export const RIVER_TABLE: P = sp(1500, 1330);
export const RIVER_TABLE_H = 92;

/** Where the digger's spade stands in the ground until you take it. */
export const RIVER_SPADE: P = sp(1336, 1346);
export const RIVER_SPADE_H = 62;

/**
 * The side channel, from its inlet in the river bank (east, upstream) to where it runs back into the river
 * (west). Nine points, so eight stretches to dig.
 */
export const RIVER_COURSE: P[] = [
  // Its two ends lie in the river's bank, so they are a step from the river and not spread out.
  [s(1310), W_RIVER - 71],
  sp(1262, 1380),
  sp(1196, 1354),
  sp(1126, 1343),
  sp(1056, 1340),
  sp(986, 1343),
  sp(916, 1354),
  sp(850, 1380),
  [s(806), W_RIVER - 67],
];
/** Half the width of the channel. */
export const RIVER_CHANNEL_HALF = 17;
/** Where along the first stretch the inlet gate stands (0 at the river, 1 at the end of the stretch). */
export const RIVER_GATE_U = 0.2;
const along = (i: number, u: number): P => [Math.round(RIVER_COURSE[i][0] + (RIVER_COURSE[i + 1][0] - RIVER_COURSE[i][0]) * u), Math.round(RIVER_COURSE[i][1] + (RIVER_COURSE[i + 1][1] - RIVER_COURSE[i][1]) * u)];
/** Where you stand to dig each stretch: its middle (the first one further on, clear of the gate). */
export const RIVER_STRETCHES: P[] = RIVER_COURSE.slice(1).map((_, i) => along(i, i === 0 ? 0.8 : 0.5));

/** The inlet gate, at the head of the first stretch, in the bank of the river. */
export const RIVER_GATE: P = along(0, RIVER_GATE_U);
export const RIVER_GATE_H = 60;

/** The sheep in the floodplain: where they graze at first (between the channel and the river). */
export const RIVER_SHEEP: P[] = [
  sp(962, 1392),
  sp(1014, 1404),
  sp(1066, 1390),
  sp(1112, 1402),
];
export const RIVER_SHEEP_H = 46;
/** The mound (the patch at 640, 1345), and where each sheep stands on it. */
export const RIVER_MOUND: P = sp(640, 1345);
export const RIVER_MOUND_SPOTS: P[] = [
  by(RIVER_MOUND, -42, -7),
  by(RIVER_MOUND, 10, 7),
  by(RIVER_MOUND, 54, -9),
  by(RIVER_MOUND, -22, 29),
];

/** The pictures this layer uses: the engine loads them, the check makes sure they exist. */
export const RIVER_ART: string[] = ['schaap', 'zandtafel', 'graafschep', 'inlaat', 'inlaat-open', 'rivier-gieter', 'rivier-dorpje', 'rivier-vlag'];

/** What stands where (checked: on land, out of the water, not inside something else, reachable from the pier). */
export const RIVER_THINGS: WaterThing[] = [
  { n: 'river-table', at: RIVER_TABLE, r: 34, tall: RIVER_TABLE_H, kind: 'solid' },
  { n: 'river-spade', at: RIVER_SPADE, r: 0, tall: RIVER_SPADE_H, kind: 'touch' },
  { n: 'river-gate', at: RIVER_GATE, r: 0, tall: RIVER_GATE_H, kind: 'touch' },
  ...RIVER_STRETCHES.map((at, i): WaterThing => ({ n: `river-stretch-${i}`, at, r: 0, tall: 30, kind: 'touch' })),
  ...RIVER_SHEEP.map((at, i): WaterThing => ({ n: `river-sheep-${i}`, at, r: 0, tall: RIVER_SHEEP_H, kind: 'touch' })),
  ...RIVER_MOUND_SPOTS.map((at, i): WaterThing => ({ n: `river-mound-${i}`, at, r: 0, tall: RIVER_SHEEP_H, kind: 'touch' })),
];
