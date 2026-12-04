import type { P } from '../geo';
import { by, s, sp, W_SQUARE } from './spread';
import { BARROW_VIEWS } from '../barrow';
import type { WaterThing } from './kit';

// Where everything of this layer stands, and what it needs: plain data, no engine (scripts/check-isles.ts reads it too).
// Job 3 of docs/waterland-plan.md: the sponge town: the pour test, tiles out and plants in (the garden planner), the wadi.

/** How many things the job counts: the pour test, the square, three gardens and the wadi (src/world/isles/water.ts takes it from here). */
export const SPONGE_NEED = 6;

// ---------- for the other layers: where the gardens and the wadi are ----------

/** The three gardens, each in front of (or beside) its house: huis-a, huis-c, huis-b. Their middles. */
export const SPONGE_GARDENS: P[] = [by(sp(1210, 840), 5, 73), by(sp(1860, 830), 0, 82), by(sp(1610, 1105), -132, -3)];
/** How big a garden is, as an oval around its middle. */
export const SPONGE_GARDEN_R = { rx: 58, ry: 32 };
/** The wadi: the low green dip between the square and the school yard. Its middle, and its size as an oval. */
export const SPONGE_WADI: P = sp(1500, 858);
export const SPONGE_WADI_R = { rx: 58, ry: 27 };

// ---------- the places where tiles come out ----------

/** A bed: a patch of paving that is lifted, carted away and planted. Its middle and its size as an oval. */
export type SpongeBed = { at: P; rx: number; ry: number };
/** A place of the job: the square (0) or a garden (1-3), with its beds. */
export type SpongePlace = { at: P; beds: SpongeBed[] };

const bed = (x: number, y: number, rx: number, ry: number): SpongeBed => ({ at: [x, y], rx, ry });
/** The square: four beds, one in each corner between the paths that cross on it. */
const SQUARE: SpongePlace = { at: [W_SQUARE.x, W_SQUARE.y], beds: [bed(s(1340), s(931), 34, 20), bed(s(1470), s(928), 38, 21), bed(s(1340), s(1036), 36, 20), bed(s(1464), s(1032), 38, 21)] };
/** A garden: a bed on each side of the tile path to the door. */
const garden = ([x, y]: P): SpongePlace => ({ at: [x, y], beds: [bed(x - 29, y, 23, 23), bed(x + 29, y, 23, 23)] });

export const SPONGE_PLACES: SpongePlace[] = [SQUARE, ...SPONGE_GARDENS.map(garden)];
/** How many beds there are in all. */
export const SPONGE_BEDS = SPONGE_PLACES.reduce((n, p) => n + p.beds.length, 0);

/** The wadi is dug in four parts, from west to east. */
export const SPONGE_WADI_PARTS: P[] = [-42, -14, 14, 42].map((dx): P => [SPONGE_WADI[0] + dx, SPONGE_WADI[1]]);

// ---------- the things of the job ----------

/** The pour test: a table with three trays (tiles, grass, plants) at the edge of the school yard. */
export const SPONGE_TEST: P = sp(1740, 902);
/** The container for the tiles: where the wheelbarrow is tipped. */
export const SPONGE_HEAP: P = sp(1335, 832);
/** The tools, and where each one stands until somebody takes it (and where it comes back when it got lost). */
export type SpongeTool = 'crowbar' | 'barrow' | 'plants' | 'spade';
export const SPONGE_TOOLS: Record<SpongeTool, { at: P; art: string; tall: number }> = {
  crowbar: { at: sp(1308, 886), art: 'koevoet', tall: 46 },
  barrow: { at: sp(1350, 884), art: 'kruiwagen', tall: 54 },
  plants: { at: sp(1690, 916), art: 'plantenkrat', tall: 44 },
  spade: { at: sp(1446, 822), art: 'shovel', tall: 50 },
};
/** How many stacks of tiles go in the wheelbarrow. */
export const SPONGE_LOAD = 3;

/** The plants that go into the open soil (pictures that exist: plants of wet land and garden flowers). */
export const SPONGE_PLANTS = ['g-iris', 'g-kingcup', 'g-daisy', 'g-fritillary', 'g-cornflower', 'g-poppy'];

/** The pictures this layer uses: the engine loads them, the check makes sure they exist. */
export const SPONGE_ART: string[] = [
  'koevoet', 'kruiwagen', 'kruiwagen-vol', ...BARROW_VIEWS, 'kruiwagen-vol-achter', 'kruiwagen-vol-voor', 'plantenkrat', 'shovel', 'tegelstapel', 'tegelcontainer', 'tegelcontainer-half', 'tegelcontainer-vol', 'gietproef', 'watering-can',
  'tuintegel', 'tuindeur', 'tuinschuurtje', 'tuinhek', 'wx-rain', 'tree',
  ...SPONGE_PLANTS,
];

/** What stands where (checked: on land, out of the water, not inside something else, reachable from the pier). */
export const SPONGE_THINGS: WaterThing[] = [
  { n: 'sponge test', at: SPONGE_TEST, r: 18, tall: 70, kind: 'touch' },
  { n: 'sponge heap', at: SPONGE_HEAP, r: 24, tall: 62, kind: 'solid' },
  ...Object.entries(SPONGE_TOOLS).map(([id, tool]): WaterThing => ({ n: `sponge ${id}`, at: tool.at, r: 0, tall: tool.tall, kind: 'touch' })),
  ...SPONGE_PLACES.flatMap((place, k) => place.beds.map((b, i): WaterThing => ({ n: `sponge bed ${k}/${i}`, at: b.at, r: 0, tall: 20, kind: 'touch' }))),
  { n: 'sponge wadi', at: SPONGE_WADI, r: 0, tall: 20, kind: 'touch' },
];
