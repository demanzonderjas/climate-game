import type { P } from '../geo';
import { PLACES, type MapPart } from './places';

// What jobs bron and kruimels add to the Koraalzee's map (src/world/isles/koraal.ts spreads it in), and where
// the plastic part's things lie. Keep to the places in ./places.ts that are meant for this part: the creek, the
// village (drain and bin), the west beach on both sides of the creek's mouth.

/** The island's coast, as koraal.ts draws it (its middle, half-axes, wobble and beach): to find places on the beach. */
const CX = 1400;
const CY = 1060;
const RX = 1290;
const RY = 1000;
const WOBBLE = [1, 1.02, 0.98, 1, 0.97, 1.02, 1, 0.98, 1.02, 1, 0.97, 1.03, 0.98, 1, 1.01, 0.99];
const BEACH = 110;

/** A place on the beach at this angle (degrees, 0 = east, 90 = south), `inset` in from the water (half the beach: its middle). */
export function onBeach(deg: number, inset = BEACH * 0.5): P {
  const a = (deg * Math.PI) / 180;
  const t = ((a + Math.PI / 2) / (Math.PI * 2)) * WOBBLE.length;
  const i = Math.floor(((t % WOBBLE.length) + WOBBLE.length) % WOBBLE.length);
  const k = t - Math.floor(t);
  const f = WOBBLE[i] * (1 - k) + WOBBLE[(i + 1) % WOBBLE.length] * k;
  return [Math.round(CX + Math.cos(a) * (RX - inset) * f), Math.round(CY + Math.sin(a) * (RY - inset * 0.9) * f)];
}

/** Where plastic washes up: the west beach, on both sides of the creek's mouth (not in it). The first six lie there at the start. */
export const LITTER_SPOTS: P[] = [162, 167, 172, 188, 193, 198, 157, 176, 184, 203, 152, 208].map((d) => onBeach(d, 50));
/** The bins on the beach, one on each side of the creek. */
export const BEACH_BINS: P[] = [onBeach(168, 150), onBeach(192, 150)];

/** The creek's mouth: where the floating boom goes across it, from bank to bank (four floats), and where the floats lie. */
const MOUTH = (() => {
  const [[ax, ay], [bx, by]] = [PLACES.creek.line[3], PLACES.creek.line[4]];
  const t = 0.5;
  const x = ax + (bx - ax) * t;
  const y = ay + (by - ay) * t;
  const len = Math.hypot(bx - ax, by - ay);
  // Across the stream: at right angles to it.
  return { x, y, nx: -(by - ay) / len, ny: (bx - ax) / len };
})();
export const BOOM_SPOTS: P[] = [-48, -16, 16, 48].map((d) => [Math.round(MOUTH.x + MOUTH.nx * d), Math.round(MOUTH.y + MOUTH.ny * d)]);
export const FLOAT_PILE: P = [330, 1000];

/** The village: its drain (where it runs into the creek's head), its bin, and where the grate and the lid lie ready. */
export const DRAIN: P = PLACES.drain;
export const BIN: P = PLACES.bin;
export const VILLAGE_KIT: P = [950, 1490];

/** Job 4: where the sieve lies by Lani's lab, and the tide line on the south beach where you scoop the sand. */
export const SIEVE_HOME: P = [1840, 1200];
export const SCOOP: P = onBeach(110, 52);

export const PLASTIC_MAP: MapPart = {
  props: [
    // The village at the creek's head: a few houses around the bin.
    { art: 'dorphuis', x: 1190, y: 1565, h: 130, r: 40 },
    { art: 'dorphuis-b', x: 1275, y: 1465, h: 122, r: 38 },
    { art: 'dorphuis-c', x: 1060, y: 1415, h: 118, r: 36 },
    // Two bins on the beach, for the plastic that washes up.
    { art: 'bin-pmd', x: BEACH_BINS[0][0], y: BEACH_BINS[0][1], h: 62, r: 16 },
    { art: 'bin-pmd', x: BEACH_BINS[1][0], y: BEACH_BINS[1][1], h: 62, r: 16 },
  ],
  npcs: [],
  paths: [
    // From the beach hut's path up into the village, and on to the creek's mouth along its north bank.
    [[1000, 1640], [1040, 1540], [1000, 1480]],
    [[640, 880], [450, 960], [330, 1010]],
  ],
  ponds: [],
};
