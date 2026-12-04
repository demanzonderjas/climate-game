import type { P } from '../geo';
import { s, sp } from './spread';
import type { WaterThing } from './kit';

// Where everything of this layer stands, and what it needs: plain data, no engine (scripts/check-isles.ts reads it too).
// Job 7 of docs/waterland-plan.md: the coast: the fan test, marram grass, sand fences, the tide gate.
//
// The dunes are the four humps of `water.dunes` along the north coast. The two outer ones still have their
// grass. The two in the middle, on both sides of the gap where the path goes to the beach, are trampled bare:
// that is the slope to plant (all numbers here in plan units: ./spread.ts). Everything for that work lies at the foot of those two dunes (x 1100 to 1800,
// y 370 to 475). The tide gate is far from there, where the river meets the sea on the west coast
// (x 440 to 560, y 1390 to 1560): two doors across the river, the wheel that moves them on the north bank
// (at the south-west foot of the mound), and the tide gauge in the water on the sea side. West of the gate the
// river is the sea's: its water stands as high as the tide. (The drill's pump pours out at x=404, on that side.)

/**
 * How many things the job counts: the fan test, the slope planted, the sand fences set, the short cuts closed,
 * the tide gate read and shut, and a look at the gauge in the storm that follows. (`water.ts` takes the job's
 * `need` from here.)
 */
export const DUNE_NEED = 6;

/** The fan test: a table with a fan and two heaps of sand, east of the gap. */
export const DUNE_FAN: P = sp(1602, 462);
export const DUNE_FAN_H = 84;

/** The crate of young marram grass: you take a tray from it. Each tray plants this many patches. */
export const DUNE_CRATE: P = sp(1694, 470);
export const DUNE_CRATE_H = 58;
export const DUNE_TRAY = 4;

/** The bare patches on the two middle dunes, each planted in one go: six on the dune west of the gap, six on the one east of it. */
export const DUNE_PATCHES: P[] = [
  sp(1030, 236), sp(1140, 222), sp(1250, 236), sp(1050, 290), sp(1158, 298), sp(1258, 288),
  sp(1550, 236), sp(1660, 222), sp(1770, 236), sp(1542, 288), sp(1642, 298), sp(1750, 290),
];
/** The two outer dunes still have their marram grass: where it grows (only to look at). */
export const DUNE_GROWN: P[] = [
  sp(900, 256), sp(968, 298), sp(912, 332),
  sp(1880, 290), sp(1960, 262), sp(2040, 296), sp(1925, 344), sp(2010, 344),
];
/** How big a patch is drawn (half its width and height), and from how far you plant it. */
export const DUNE_PATCH = { rx: 66, ry: 36, reach: 64 };

/** The stack of sand fences, west of the gap, and where the four fences go: on the low shoulders of the two dunes, on both sides of the gap. */
export const DUNE_FENCES: P = sp(1156, 466);
export const DUNE_FENCE_H = 56;
export const DUNE_FENCE_SPOTS: P[] = [
  sp(1322, 226), sp(1326, 312), sp(1478, 226), sp(1474, 312),
];

/** The signs that close a short cut, and the three short cuts: trampled tracks over the dunes, each with the place of its sign where it leaves the path. */
export const DUNE_SIGNS: P = sp(1088, 460);
export const DUNE_SIGN_H = 62;
export const DUNE_CUTS: { sign: P; track: P[] }[] = [
  { sign: sp(1338, 376), track: [sp(1384, 408), sp(1338, 350), sp(1262, 262), sp(1196, 196), sp(1178, 132)] },
  { sign: sp(1462, 376), track: [sp(1416, 408), sp(1462, 350), sp(1540, 262), sp(1606, 196), sp(1626, 132)] },
  { sign: sp(1774, 404), track: [sp(1752, 456), sp(1776, 384), sp(1790, 300), sp(1800, 212), sp(1812, 140)] },
];
/** The one path that stays: from the end of the brick path through the gap to the beach. */
export const DUNE_PATH: P[] = [sp(1400, 420), sp(1400, 330), sp(1400, 230), sp(1400, 130), sp(1400, 70)];

/**
 * The tide gate, where the river meets the sea. `x`: where its two doors cross the river; `north`, `south`: the
 * river's banks there. The wheel on the north bank moves the doors; the gauge stands in the water on the sea side.
 */
export const DUNE_GATE = { x: s(500), north: s(1500) - 65, south: s(1500) + 54 };
export const DUNE_WHEEL: P = [DUNE_GATE.x + 40, s(1500) - 100];
export const DUNE_WHEEL_H = 72;
export const DUNE_GAUGE: P = [DUNE_GATE.x - 48, s(1500) - 34];
export const DUNE_GAUGE_H = 96;

/** The pictures this layer uses: the engine loads them, the check makes sure they exist. */
export const DUNE_ART: string[] = [
  'helmgras', 'helmgras-bak', 'helmgras-kar', 'stuifscherm', 'duinbord', 'windproef', 'ventilator', 'sluiswiel', 'duinzee',
  // In the tide gate screen: the town behind the gate, what swims and sails through it, and Sami's forecast.
  'huis-a', 'house', 'vis', 'punter', 'kid-1', 'sun', 'wx-partly', 'wx-wind', 'wx-storm',
];

/** What stands where (checked: on land, out of the water, not inside something else, reachable from the pier). */
export const DUNE_THINGS: WaterThing[] = [
  { n: 'dune-fan', at: DUNE_FAN, r: 26, tall: DUNE_FAN_H, kind: 'solid' },
  { n: 'dune-crate', at: DUNE_CRATE, r: 22, tall: DUNE_CRATE_H, kind: 'solid' },
  { n: 'dune-fences', at: DUNE_FENCES, r: 22, tall: DUNE_FENCE_H, kind: 'solid' },
  { n: 'dune-signs', at: DUNE_SIGNS, r: 18, tall: DUNE_SIGN_H, kind: 'solid' },
  { n: 'dune-wheel', at: DUNE_WHEEL, r: 14, tall: DUNE_WHEEL_H, kind: 'touch' },
  ...DUNE_PATCHES.map((at, i): WaterThing => ({ n: `dune-patch-${i}`, at, r: 0, tall: 40, kind: 'touch' })),
  ...DUNE_FENCE_SPOTS.map((at, i): WaterThing => ({ n: `dune-fence-${i}`, at, r: 0, tall: 50, kind: 'touch' })),
  ...DUNE_CUTS.map((c, i): WaterThing => ({ n: `dune-sign-${i}`, at: c.sign, r: 0, tall: DUNE_SIGN_H, kind: 'touch' })),
];
