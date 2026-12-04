import type { P } from './geo';
import type { Box, WaterDef } from './isles/types';

// Where the water of Waterland lies, worked out from its definition: the river as a smooth line, the
// ditches, and the places you can cross. No drawing and no game loop, so the engine (waterland.ts) and
// the island check (scripts/check-isles.ts) both use it.

/** The same curve the paths are drawn with (through the middle of each pair of points), as many short pieces. */
export function smooth(line: P[], steps = 12): P[] {
  if (line.length < 3) return line.map(([x, y]): P => [x, y]);
  const out: P[] = [line[0]];
  let from = line[0];
  for (let i = 1; i < line.length; i++) {
    const last = i === line.length - 1;
    const to: P = last ? line[i] : [(line[i][0] + line[i + 1][0]) / 2, (line[i][1] + line[i + 1][1]) / 2];
    for (let k = 1; k <= steps; k++) {
      const u = k / steps;
      out.push(last
        ? [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u]
        : [(1 - u) ** 2 * from[0] + 2 * (1 - u) * u * line[i][0] + u * u * to[0], (1 - u) ** 2 * from[1] + 2 * (1 - u) * u * line[i][1] + u * u * to[1]]);
    }
    from = to;
  }
  return out;
}

/** How far (x, y) is from a line through these points. */
export function toLine(line: P[], x: number, y: number): number {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1];
    const dx = line[i][0] - ax;
    const dy = line[i][1] - ay;
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(x - ax - dx * u, y - ay - dy * u));
  }
  return best;
}

type Bounds = { x0: number; y0: number; x1: number; y1: number };
const boundsOf = (line: P[], pad: number): Bounds => ({
  x0: Math.min(...line.map((p) => p[0])) - pad,
  y0: Math.min(...line.map((p) => p[1])) - pad,
  x1: Math.max(...line.map((p) => p[0])) + pad,
  y1: Math.max(...line.map((p) => p[1])) + pad,
});
const within = (b: Bounds, x: number, y: number) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1;
export const inBox = (b: Box, x: number, y: number, pad = 0) => x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad;

/** The water of one island, ready to ask things of. */
export type Waters = {
  /** The river and the dike as the smooth lines they are drawn with. */
  river: P[];
  dike: P[];
  /** In the river's bed or in a ditch, with `pad` to spare, wherever there is no bridge or plank. */
  wet: (x: number, y: number, pad?: number) => boolean;
  /** On a bridge or a plank. */
  crossing: (x: number, y: number) => boolean;
  /** For each plank over a ditch: whether the ditch under it runs from west to east (so you cross it going north or south). */
  across: boolean[];
};

export function watersOf(def: WaterDef): Waters {
  const river = smooth(def.river.line);
  const dike = smooth(def.dike.line);
  const riverBox = boundsOf(river, def.river.half + 40);
  const halves = def.ditches.map((_, i) => (def.canal.ditches.includes(i) ? def.canal.half : def.ditchHalf));
  const ditchBoxes = def.ditches.map((d, i) => boundsOf(d, halves[i] + 40));
  const crossing = (x: number, y: number) => def.crossings.some((c) => inBox(c, x, y));
  const wet = (x: number, y: number, pad = 0) => {
    if (crossing(x, y)) return false;
    // The islet in its pool is dry (and so is its edge, `pad` or not).
    const il = def.islet;
    if (((x - il.x) / il.rx) ** 2 + ((y - il.y) / il.ry) ** 2 < 1) return false;
    if (within(riverBox, x, y) && toLine(river, x, y) < def.river.half + pad) return true;
    if (def.pools.some((o) => ((x - o.x) / (o.rx + pad)) ** 2 + ((y - o.y) / (o.ry + pad)) ** 2 < 1)) return true;
    return def.ditches.some((d, i) => within(ditchBoxes[i], x, y) && toLine(d, x, y) < halves[i] + pad);
  };
  const across = def.crossings.map((c) => {
    const mx = c.x + c.w / 2;
    const my = c.y + c.h / 2;
    const near = def.ditches.reduce((a, b) => (toLine(a, mx, my) <= toLine(b, mx, my) ? a : b));
    return Math.abs(near[near.length - 1][0] - near[0][0]) >= Math.abs(near[near.length - 1][1] - near[0][1]);
  });
  return { river, dike, wet, crossing, across };
}
