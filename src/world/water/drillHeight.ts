import type { P } from '../geo';
import type { IsleDef } from '../isles/types';
import { inBox, smooth, watersOf } from '../waterGeo';

// The height map of Waterland for the storm plan (job 10): how high every place of the island lies, worked out
// from the island's own definition (src/world/isles/water.ts), so the map on Jet's table is the island you
// walk on. No drawing and no engine: the plan screen colours it, and the engine asks it which doors lie lowest.
//
// Heights are in metres above (or below) the sea on an ordinary day. How they follow from the definition:
//
//   - The sea is everything outside the island's outline (`geo.sand`); the river's bed, the ditches, the pools
//     and the pond are water.
//   - The dunes (`water.dunes`) are the highest: each hump rises from 2 m at its rim to 9 m at its top.
//   - The beach (inside `geo.sand`, outside `geo.grass`) lies at 1.5 m.
//   - The dike (`water.dike`) is 5 m on its crest and slopes down on both sides.
//   - South of the river the land is a high bank (2 m): the shop and the pier stand there.
//   - Between the dike and the river lies the floodplain (0.4 m: it may get wet), and in it the mound (the
//     small patch of `geo.patches` there), 4.4 m at its top.
//   - North of the dike is the land the dike keeps dry, and all of it lies low. It slopes down from the foot
//     of the dunes (+1 m) to the dike canal at the foot of the dike (-2.5 m): the canal is where it is because
//     that is where the water runs to. So the houses nearest the canal lie lowest. The land is a little
//     higher towards the east and west ends, the polder's fields (`water.fields`) lie 0.6 m lower still (they
//     are pumped dry), the marsh is a soggy dip, and the street where the rain of the roofs comes to stand
//     (the basin that job `rain` fixes) is a dip of its own.
//
// The map shows the heights in five bands, from very low to very high (`DRILL_BANDS`).

/** A place that is not land: the sea around the island, or water on it. */
export const DRILL_SEA = -2;
export const DRILL_WET = -1;
/** Where one band of the map ends and the next begins (metres): very low, low, middle, high, very high. */
export const DRILL_BANDS = [-1.25, -0.3, 1.2, 3.5];
/** Which part of the island a place belongs to: what can flood it. */
export const DRILL_ZONE = { none: 0, town: 1, field: 2, plain: 3, bank: 4, high: 5 } as const;

export const drillBand = (h: number) => DRILL_BANDS.filter((edge) => h >= edge).length;

/** The outline the island is drawn with: a smooth curve through the middles of each pair of points. */
function outline(points: P[]): P[] {
  const out: P[] = [];
  const n = points.length;
  const mid = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let cur = mid(points[n - 1], points[0]);
  for (let i = 0; i < n; i++) {
    const end = mid(points[i], points[(i + 1) % n]);
    for (let k = 1; k <= 14; k++) {
      const u = k / 14;
      out.push([(1 - u) ** 2 * cur[0] + 2 * (1 - u) * u * points[i][0] + u * u * end[0], (1 - u) ** 2 * cur[1] + 2 * (1 - u) * u * points[i][1] + u * u * end[1]]);
    }
    cur = end;
  }
  return out;
}

function inside(poly: P[], x: number, y: number): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

/** How far south a line that runs from west to east lies at `x`. */
function southAt(line: P[], x: number): number {
  if (x <= line[0][0]) return line[0][1];
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1];
    const [bx, by] = line[i];
    if (x <= bx) return ay + ((by - ay) * (x - ax)) / (bx - ax || 1);
  }
  return line[line.length - 1][1];
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** 1 in the middle of an oval, 0 on its rim and beyond. */
const dome = (o: { x: number; y: number; rx: number; ry: number }, x: number, y: number, grow = 1) =>
  Math.max(0, 1 - ((x - o.x) / (o.rx * grow)) ** 2 - ((y - o.y) / (o.ry * grow)) ** 2);

/** What is needed to know of a place before its height can be told: inside the island's outlines, and where the river and the dike lie at its `x`. */
type Where = { sand: boolean; grass: boolean; riverY: number; dikeY: number };

export type DrillHeights = {
  /** The height of a place in metres, or `DRILL_SEA` / `DRILL_WET` where there is no land. */
  at: (x: number, y: number) => number;
  /** What can flood it (`DRILL_ZONE`). */
  zone: (x: number, y: number) => number;
  /** The mound in the floodplain. */
  mound: { x: number; y: number; rx: number; ry: number } | null;
  /** The whole island as a grid of little squares, for the map. */
  grid: (box: { x: number; y: number; w: number; h: number }, cell: number) => DrillGrid;
};

/** The island as a grid of little squares: the height of each (or sea / water) and its zone. */
export type DrillGrid = { x: number; y: number; w: number; h: number; cols: number; rows: number; high: Float32Array; zone: Uint8Array };

export function drillHeights(def: IsleDef): DrillHeights {
  const g = def.geo;
  const wd = def.water!;
  const sand = outline(g.sand);
  const grass = outline(g.grass);
  const waters = watersOf(wd);
  const river = smooth(wd.river.line);
  const dike = waters.dike;
  const canalY = wd.ditches[wd.canal.ditches[0]][0][1];
  const dunesFoot = Math.max(...wd.dunes.map((d) => d.y + d.ry));
  // The mound: the small patch that lies between the dike and the river.
  const mound = g.patches?.filter((p) => p.rx < 200 && p.y > southAt(dike, p.x) && p.y < southAt(river, p.x)).sort((a, b) => a.rx - b.rx)[0] ?? null;
  // The marsh: the patch around the pond.
  const pond = g.ponds[0];
  const marsh = pond ? (g.patches?.find((p) => dome(p, pond.x, pond.y) > 0) ?? null) : null;
  const street = wd.basins.find((b) => b.fix === 'rain');
  const middle = street?.x ?? g.w / 2;
  const where = (x: number, y: number): Where => ({ sand: inside(sand, x, y), grass: inside(grass, x, y), riverY: southAt(river, x), dikeY: southAt(dike, x) });

  const zoneOf = (x: number, y: number, w: Where): number => {
    if (!w.sand) return DRILL_ZONE.none;
    if (y > w.riverY) return y < w.riverY + wd.river.half + 170 ? DRILL_ZONE.bank : DRILL_ZONE.high;
    if (y > w.dikeY) return DRILL_ZONE.plain;
    if (!w.grass || wd.dunes.some((d) => dome(d, x, y) > 0)) return DRILL_ZONE.high;
    return wd.fields.some((f) => inBox(f, x, y)) ? DRILL_ZONE.field : DRILL_ZONE.town;
  };

  const heightOf = (x: number, y: number, w: Where): number => {
    if (!w.sand) return DRILL_SEA;
    // (A bridge is no land either: on the map the water runs on under it.)
    if (waters.wet(x, y) || waters.crossing(x, y) || g.ponds.some((o) => dome(o, x, y) > 0)) return DRILL_WET;
    let h = -9;
    for (const d of wd.dunes) {
      const q = dome(d, x, y);
      if (q > 0) h = Math.max(h, 2 + 7 * q);
    }
    if (h > -9) return h;
    if (!w.grass) return 1.5;
    if (y > w.riverY) return 2;
    // The dike: its crest, and a slope of 40 on both sides.
    const crest = clamp(1 - (Math.abs(y - w.dikeY) - wd.dike.half) / 40);
    if (y > w.dikeY) {
      const top = mound ? 4 * Math.min(1, dome(mound, x, y) * 2.2) : 0;
      return Math.max(0.4 + top, 5 * crest);
    }
    const down = clamp((y - dunesFoot) / (canalY - dunesFoot));
    let low = 1 - 3.5 * down + 0.4 * ((x - middle) / 1100) ** 2;
    if (wd.fields.some((f) => inBox(f, x, y))) low -= 0.6;
    if (marsh) low -= 0.5 * dome(marsh, x, y);
    if (street) low -= 0.9 * dome(street, x, y, 2.2);
    return low + crest * (5 - low);
  };

  /** Where an outline crosses the line at this `y`, from west to east: inside is between the first and second, the third and fourth, ... */
  const cuts = (poly: P[], y: number): number[] => {
    const xs: number[] = [];
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i];
      const [xj, yj] = poly[j];
      if (yi > y !== yj > y) xs.push(((xj - xi) * (y - yi)) / (yj - yi) + xi);
    }
    return xs.sort((a, b) => a - b);
  };
  const between = (xs: number[], x: number) => xs.filter((v) => v < x).length % 2 === 1;

  const grid = (box: { x: number; y: number; w: number; h: number }, cell: number): DrillGrid => {
    const cols = Math.round(box.w / cell);
    const rows = Math.round(box.h / cell);
    const high = new Float32Array(cols * rows);
    const zone = new Uint8Array(cols * rows);
    // The river and the dike run from west to east: once for every column.
    const riverY = Array.from({ length: cols }, (_, c) => southAt(river, box.x + (c + 0.5) * cell));
    const dikeY = Array.from({ length: cols }, (_, c) => southAt(dike, box.x + (c + 0.5) * cell));
    for (let r = 0; r < rows; r++) {
      const y = box.y + (r + 0.5) * cell;
      const inSand = cuts(sand, y);
      const inGrass = cuts(grass, y);
      for (let c = 0; c < cols; c++) {
        const x = box.x + (c + 0.5) * cell;
        const w: Where = { sand: between(inSand, x), grass: between(inGrass, x), riverY: riverY[c], dikeY: dikeY[c] };
        high[r * cols + c] = heightOf(x, y, w);
        zone[r * cols + c] = zoneOf(x, y, w);
      }
    }
    return { ...box, cols, rows, high, zone };
  };

  return { at: (x, y) => heightOf(x, y, where(x, y)), zone: (x, y) => zoneOf(x, y, where(x, y)), mound, grid };
}
