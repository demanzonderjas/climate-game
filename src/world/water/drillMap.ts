import type { P } from '../geo';
import { by, s, sp, W_CANAL, W_DIKE, W_RIVER } from './spread';
import type { WaterThing } from './kit';

// Where everything of this layer stands, and what it needs: plain data, no engine (scripts/check-isles.ts reads it too).
// Job 10 of docs/waterland-plan.md: the big storm drill: the storm plan on the map, then the storm itself.
//
// What is this layer's own: the plan table and the storm bell at Jet's dike watch house, the heap of sandbags
// beside them, and the pump with its three solar panels at the pumping mill. Everything else the drill uses
// belongs to the layers of the earlier jobs, and is read from their maps: the tide gate (duneMap.ts), the
// weirs (droughtMap.ts), the sheep, the mound and the side channel (riverMap.ts).

/** How many places you go and look at while the storm is on (out of all there are: see `DrillEngine.drillSpots`). */
export const DRILL_LOOKS = 3;
/** How many things the job counts: the plan, the places you look at in the storm, and Jet's all-clear. (`need` in src/world/isles/water.ts.) */
export const DRILL_NEED = 1 + DRILL_LOOKS + 1;

/** How many sandbags there are, and how many a door needs to stay dry. */
export const DRILL_BAGS = 6;
export const DRILL_BAGS_DOOR = 2;

/** At the dike watch house (plan 2180, 1080): the table with the height map, the storm bell on its post, and the heap of sandbags. */
export const DRILL_TABLE: P = sp(2322, 1036);
export const DRILL_BELL: P = sp(2080, 1104);
export const DRILL_HEAP: P = sp(2010, 1045);
/** At the pumping mill (plan 480, 1080): the pump on the bank of the mill's pool, and the solar panels that help the mill drive it. */
const POOL: P = [s(545), W_CANAL - 10];
export const DRILL_PUMP: P = by(POOL, -113, 8);
export const DRILL_PANELS: P[] = [by(DRILL_PUMP, -116, -74), by(DRILL_PUMP, -70, -74), by(DRILL_PUMP, -24, -74)];
/** The pump's pipe: from the pool, through the pump, over the dike, to where it pours out at the foot of the dike on the river side. */
export const DRILL_PIPE: P[] = [by(DRILL_PUMP, 36, 2), by(DRILL_PUMP, 0, -10), [DRILL_PUMP[0] - 12, W_DIKE - 27], [DRILL_PUMP[0] - 16, W_DIKE + 17], [DRILL_PUMP[0] - 20, W_DIKE + 51]];
/** From there the water runs down a little gully into the river. */
export const DRILL_GULLY: P[] = [[DRILL_PUMP[0] - 20, W_DIKE + 55], [DRILL_PUMP[0] - 28, s(1350)], [DRILL_PUMP[0] - 22, s(1400)], [DRILL_PUMP[0] - 28, W_RIVER - 49]];
/**
 * The doors of the town: every house and the school of `props` in src/world/isles/water.ts, by their picture.
 * `at` is where the building stands, `door` where its doorstep is (there the sandbags lie), `stand` where you
 * (and a neighbour) stand to look at it. Which doors lie lowest is not written here: the height map says so
 * (see drillHeight.ts).
 */
export type DrillDoor = { id: string; art: string; at: P; door: P; stand: P; h: number };
const door = (id: string, art: string, at: P, d: P, st: P, h: number): DrillDoor => ({ id, art, at, door: by(at, d[0], d[1]), stand: by(at, st[0], st[1]), h });
export const DRILL_DOORS: DrillDoor[] = [
  door('koos', 'house', sp(1195, 1105), [-15, -8], [-37, 37], 150),
  door('b', 'huis-b', sp(1610, 1105), [-59, -19], [-44, 41], 170),
  door('jet', 'dijkhuis', sp(2180, 1080), [30, -4], [16, 46], 180),
  door('a', 'huis-a', sp(1210, 840), [-14, -8], [-14, 32], 205),
  door('school', 'school', sp(1640, 810), [0, -4], [0, 36], 175),
  door('c', 'huis-c', sp(1860, 830), [-10, -8], [-10, 32], 190),
];

/** The neighbours who come out when the bell rings: where each stands in the storm, by the low doors. */
export const DRILL_NEIGHBOURS: P[] = [sp(1118, 1140), sp(1612, 1148), sp(2150, 1112)];

/** How tall the things are drawn. */
export const DRILL_H = { table: 78, bell: 120, heap: 64, pump: 74, panel: 54, bag: 36 };

/** The pictures this layer uses: the engine loads them, the check makes sure they exist. */
export const DRILL_ART: string[] = ['kaarttafel', 'stormbel', 'zandzak', 'zandzakken', 'gemaalpomp', 'paneel', 'poldermolen', 'schaap', 'sluiswiel', 'handwiel', 'house', 'huis-a', 'huis-b', 'huis-c', 'school', 'dijkhuis', 'wx-storm'];

/** What stands where (checked: on land, out of the water, not inside something else, reachable from the pier). */
export const DRILL_THINGS: WaterThing[] = [
  { n: 'drill plan table', at: DRILL_TABLE, r: 22, tall: DRILL_H.table, kind: 'solid' },
  { n: 'drill storm bell', at: DRILL_BELL, r: 10, tall: DRILL_H.bell, kind: 'solid' },
  { n: 'drill sandbags', at: DRILL_HEAP, r: 24, tall: DRILL_H.heap, kind: 'solid' },
  { n: 'drill pump', at: DRILL_PUMP, r: 18, tall: DRILL_H.pump, kind: 'solid' },
  ...DRILL_PANELS.map((at, i): WaterThing => ({ n: `drill solar panel ${i + 1}`, at, r: 14, tall: DRILL_H.panel, kind: 'solid' })),
];
