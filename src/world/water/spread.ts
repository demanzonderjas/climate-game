import type { P } from '../geo';

// Waterland is laid out in plan units: the numbers in src/world/isles/water.ts and the layers' maps (./*Map.ts).
// The island itself is SPREAD times as big: every place moves out by that much, while the things standing there
// (houses, trees, tables, sheep) keep their size. So there is more room between them.
//
// Write a place as `sp(x, y)` (or `s(n)` for one number) with the plan numbers. Something that belongs to
// something else (a door to its house, a sheep to its pen, a stage to its pool, a bank to its waterway) is
// written as a step from that thing in world units, so it stays right beside it.

export const SPREAD = 1.5;
/** A plan number in world units. */
export const s = (n: number): number => Math.round(n * SPREAD);
/** A plan place in world units. */
export const sp = (x: number, y: number): P => [s(x), s(y)];
/** A step of (dx, dy) world units from `at`. */
export const by = (at: P, dx: number, dy: number): P => [at[0] + dx, at[1] + dy];

// ---------- places more than one file needs ----------

/** The square in the middle of the town: its middle and its paving as an oval. */
export const W_SQUARE = { x: s(1400), y: s(980), rx: s(190), ry: s(96) };
/** The marsh: its patch of ground (the pond lies in it). */
export const W_MARSH = { x: s(2200), y: s(560), rx: s(270), ry: s(150) };
/** The canal along the inside foot of the dike, the dike's crest and the river: how far south each one lies. */
export const W_CANAL = s(1178);
export const W_DIKE = s(1245);
export const W_RIVER = s(1495);
