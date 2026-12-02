import type { P } from '../geo';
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

/** At the dike watch house (2180, 1080): the table with the height map, the storm bell on its post, and the heap of sandbags. */
export const DRILL_TABLE: P = [2322, 1036];
export const DRILL_BELL: P = [2080, 1104];
export const DRILL_HEAP: P = [2028, 1120];
/** At the pumping mill (480, 1080): the pump on the bank of the mill's pool, and the solar panels that help the mill drive it. */
export const DRILL_PUMP: P = [432, 1176];
export const DRILL_PANELS: P[] = [[316, 1102], [362, 1102], [408, 1102]];
/** The pump's pipe: from the pool, through the pump, over the dike, to where it pours out at the foot of the dike on the river side. */
export const DRILL_PIPE: P[] = [[468, 1178], [432, 1166], [420, 1218], [416, 1262], [412, 1296]];
/** From there the water runs down a little gully into the river. */
export const DRILL_GULLY: P[] = [[412, 1300], [404, 1350], [410, 1400], [404, 1446]];
/**
 * The doors of the town: every house and the school of `props` in src/world/isles/water.ts, by their picture.
 * `at` is where the building stands, `door` where its doorstep is (there the sandbags lie), `stand` where you
 * (and a neighbour) stand to look at it. Which doors lie lowest is not written here: the height map says so
 * (see drillHeight.ts).
 */
export type DrillDoor = { id: string; art: string; at: P; door: P; stand: P; h: number };
export const DRILL_DOORS: DrillDoor[] = [
  { id: 'koos', art: 'house', at: [1195, 1105], door: [1180, 1097], stand: [1158, 1142], h: 150 },
  { id: 'b', art: 'huis-b', at: [1610, 1105], door: [1551, 1086], stand: [1566, 1146], h: 170 },
  { id: 'jet', art: 'dijkhuis', at: [2180, 1080], door: [2210, 1076], stand: [2196, 1126], h: 180 },
  { id: 'a', art: 'huis-a', at: [1210, 840], door: [1196, 832], stand: [1196, 872], h: 205 },
  { id: 'school', art: 'school', at: [1640, 810], door: [1640, 806], stand: [1640, 846], h: 175 },
  { id: 'c', art: 'huis-c', at: [1860, 830], door: [1850, 822], stand: [1850, 862], h: 190 },
];

/** The neighbours who come out when the bell rings: where each stands in the storm, by the low doors. */
export const DRILL_NEIGHBOURS: P[] = [[1118, 1140], [1612, 1148], [2150, 1112]];

/** How tall the things are drawn. */
export const DRILL_H = { table: 78, bell: 120, heap: 64, pump: 74, panel: 54, bag: 22 };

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
