import type { P } from '../geo';
import { PLACES, type MapPart } from './places';

// What job schildpad adds to the Koraalzee's map (src/world/isles/koraal.ts spreads it in), and where on the
// turtle beach its things lie. The turtle beach is the stretch of beach between PLACES.turtleBeach's angles.
//
// A place on the beach is given by its angle round the island (degrees, 0 = east, 90 = south) and how far in
// from the water's edge it lies (`inset`: 0 is the edge of the sand, the beach is 110 wide, then the grass).
// The coast is the same wobbly oval as koraal.ts draws (its `ring`), copied here so this part keeps to itself.

const CX = 1400;
const CY = 1060;
const RX = 1290;
const RY = 1000;
const WOBBLE = [1, 1.02, 0.98, 1, 0.97, 1.02, 1, 0.98, 1.02, 1, 0.97, 1.03, 0.98, 1, 1.01, 0.99];
/** How wide the beach is (koraal.ts `BEACH`). */
export const BEACH_W = 110;

/** The point on the beach at this angle, `inset` in from the water's edge (negative: out in the sea). */
export function shore(deg: number, inset: number): P {
  const a = (deg * Math.PI) / 180;
  const t = ((a + Math.PI / 2) / (Math.PI * 2)) * WOBBLE.length;
  const i = Math.floor(((t % WOBBLE.length) + WOBBLE.length) % WOBBLE.length);
  const k = t - Math.floor(t);
  const f = WOBBLE[i] * (1 - k) + WOBBLE[(i + 1) % WOBBLE.length] * k;
  return [CX + Math.cos(a) * (RX - inset) * f, CY + Math.sin(a) * (RY - inset * 0.9) * f];
}

/** The angle round the island of a point, and how far in from the water's edge it lies. */
export function onShore(x: number, y: number): { deg: number; inset: number } {
  const deg = (Math.atan2((y - CY) / RY, (x - CX) / RX) * 180) / Math.PI;
  // How far the edge and a point 100 further in lie from the middle, along this line: the inset in between.
  const [ex, ey] = shore(deg, 0);
  const [ix, iy] = shore(deg, 100);
  const out = Math.hypot(ex - CX, ey - CY);
  const inn = Math.hypot(ix - CX, iy - CY);
  return { deg, inset: ((out - Math.hypot(x - CX, y - CY)) / (out - inn)) * 100 };
}

const round = ([x, y]: P): P => [Math.round(x), Math.round(y)];
const { from, to } = PLACES.turtleBeach;

/** The highest the sea comes on a sick island: the line of seaweed it leaves, which job 9 marks with sticks. */
export const TIDE_LINE = 64;

export const TURTLE = {
  /** The beach between these angles. */
  from,
  to,
  /** The three nests that lie too low, below the tide line (where the sea of a sick island reaches them). */
  low: [shore(45, 40), shore(56, 42), shore(67, 40)].map(round),
  /** The three safe places higher up, near the grass, where the nests go. The first lies in a palm's shade. */
  spots: [shore(50, 94), shore(61, 96), shore(71, 94)].map(round),
  /** How warm the sand of each safe place is (degrees): the palm keeps the first one cool. */
  warmth: [28, 31, 33],
  /** Where the sticks of the tide line stand once it is marked. */
  sticks: [shore(46, TIDE_LINE + 3), shore(57, TIDE_LINE + 3), shore(68, TIDE_LINE + 3)].map(round),
  /** Kai's things for the nests lie on the sand by the grass: the bundle of sticks, the spade, the probe, the palm leaves. */
  kit: {
    sticks: round(shore(57, 128)),
    spade: round(shore(59, 132)),
    probe: round(shore(61, 130)),
    leaves: round(shore(64, 128)),
  },
  /** The village's street lamps by the beach. */
  lamps: PLACES.lamps,
  /** The palm whose shade keeps the first safe place cool. */
  palm: round(shore(49, 138)),
};

export const TURTLE_MAP: MapPart = {
  props: [{ art: 'palm', x: TURTLE.palm[0], y: TURTLE.palm[1], h: 150, r: 14 }],
  npcs: [],
  paths: [],
  ponds: [],
};
