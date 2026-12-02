import type { RiverModel } from './riverText';

// The three rivers of the sand table, cut through from bank to bank, and how high the same flood stands in each.
//
// Each river is a line of ground heights (`ground`, from left to right; the town lies on the left). How high the
// water comes is worked out, not made up: every bit of the width carries water according to how deep it is there
// (deep water runs much faster than shallow water: depth to the power 5/3, as in Manning's formula for a river),
// and the level is where all those bits together carry the whole flood. A narrow river between high dikes has
// to rise very far for that; one with land beside it far less; one with a second deep channel less still.
// The flood is a little more than the narrow river can carry brimful, so there the water just comes over the dike.

type Pt = [number, number];

/** The picture of a river: 400 wide and 150 high. Heights are counted up from the river bed. */
export const TABLE_VIEW = { w: 400, h: 150 };
/** Where height 0 (the river bed) is drawn, from the top. */
const BED_Y = 128;
export const tableY = (h: number) => BED_Y - h;
/** How high the land lies, and the stripes on the gauge by the town: how many, and how high each is. */
export const TABLE_LAND = 34;
export const TABLE_STRIPES = 6;
export const TABLE_STRIPE = 8;

export type TableModel = {
  ground: Pt[];
  /** The tops of the two dikes (their middles): the water stands between them. */
  span: [number, number];
  crest: number;
  /** Where the gauge stands (at the foot of the dike on the town's side), and where that dike ends on the town's side. */
  gauge: number;
  foot: number;
};

const BED: Pt[] = [[181, 34], [193, 0], [237, 0], [249, 34]];
const WIDE_LEFT: Pt[] = [[0, 34], [72, 34], [86, 70], [94, 70], [108, 34]];
const WIDE_RIGHT: Pt[] = [[322, 34], [336, 70], [344, 70], [358, 34], [400, 34]];

export const TABLE_MODELS: Record<RiverModel, TableModel> = {
  // High dikes right beside the river.
  narrow: {
    ground: [[0, 34], [125, 34], [149, 84], [157, 84], ...BED, [273, 84], [281, 84], [305, 34], [400, 34]],
    span: [153, 277], crest: 84, gauge: 181, foot: 125,
  },
  // Lower dikes far apart: land on both sides that may get wet.
  plain: { ground: [...WIDE_LEFT, ...BED, ...WIDE_RIGHT], span: [90, 340], crest: 70, gauge: 108, foot: 72 },
  // The same, with a second channel dug through the land on the far side.
  channel: { ground: [...WIDE_LEFT, ...BED, [262, 34], [274, 4], [306, 4], [318, 34], ...WIDE_RIGHT], span: [90, 340], crest: 70, gauge: 108, foot: 72 },
};

const heightAt = (ground: Pt[], x: number): number => {
  for (let i = 1; i < ground.length; i++) {
    const [x0, h0] = ground[i - 1];
    const [x1, h1] = ground[i];
    if (x <= x1) return x1 === x0 ? h1 : h0 + ((h1 - h0) * (x - x0)) / (x1 - x0);
  }
  return ground[ground.length - 1][1];
};

/** How much water a river carries when it stands `level` high. */
const carries = (m: TableModel, level: number): number => {
  let sum = 0;
  for (let x = m.span[0]; x <= m.span[1]; x++) sum += Math.max(0, level - heightAt(m.ground, x)) ** (5 / 3);
  return sum;
};

/** The flood: a little more than the narrow river carries when it is full to the top of its dikes. */
const FLOOD = carries(TABLE_MODELS.narrow, TABLE_MODELS.narrow.crest) * 1.05;
/** Before the flood a little water runs in the bed. */
const LOW = 0.02;

export type TableWater = { level: number; spill: number };

const waterFor = (m: TableModel, flow: number): TableWater => {
  const full = carries(m, m.crest);
  if (flow >= full) return { level: m.crest, spill: Math.min(1, (flow - full) / Math.max(1, FLOOD - full)) };
  let [lo, hi] = [0, m.crest];
  for (let k = 0; k < 30; k++) {
    const mid = (lo + hi) / 2;
    if (carries(m, mid) < flow) lo = mid;
    else hi = mid;
  }
  return { level: lo, spill: 0 };
};

const STEPS = 80;
const TABLE = Object.fromEntries(
  (Object.keys(TABLE_MODELS) as RiverModel[]).map((kind) => [
    kind,
    Array.from({ length: STEPS + 1 }, (_, i) => {
      // The flood comes on gently, and eases off at its top.
      const q = i / STEPS;
      return waterFor(TABLE_MODELS[kind], FLOOD * (LOW + (1 - LOW) * q * q * (3 - 2 * q)));
    }),
  ]),
) as Record<RiverModel, TableWater[]>;

/** The water in a river while the flood is poured in: `p` from 0 (not yet) to 1 (all of it). */
export function tableWater(kind: RiverModel, p: number): TableWater {
  return TABLE[kind][Math.round(Math.min(1, Math.max(0, p)) * STEPS)];
}

/** How many stripes of the gauge by the town are wet when the whole flood is in. */
export function tableWet(kind: RiverModel): number {
  const { level } = tableWater(kind, 1);
  return Math.min(TABLE_STRIPES, Math.max(0, Math.round((level - TABLE_LAND) / TABLE_STRIPE)));
}

/** The river that keeps its town driest. */
export const TABLE_BEST: RiverModel = 'channel';
