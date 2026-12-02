// The cable puzzle of the workshop, without any screen code: laying the cables,
// turning tiles and working out where the power goes.

/** One puzzle per windmill; each one a little harder. */
export const LEVELS = [
  { decoys: 3, cols: 3, rows: 3, source: 1, lamps: [1] },
  { decoys: 5, cols: 4, rows: 3, source: 0, lamps: [0, 2] },
  { decoys: 6, cols: 4, rows: 4, source: 1, lamps: [0, 3] },
];

// A cable tile joins some of its four sides: north, east, south, west.
export const N = 1;
export const E = 2;
export const S = 4;
export const W = 8;
export const SIDES = [
  { bit: N, dc: 0, dr: -1, back: S },
  { bit: E, dc: 1, dr: 0, back: W },
  { bit: S, dc: 0, dr: 1, back: N },
  { bit: W, dc: -1, dr: 0, back: E },
];
/** The sides a tile joins after `turns` quarter turns clockwise. */
export const turned = (mask: number, turns: number) => {
  const k = ((turns % 4) + 4) % 4;
  return ((mask << k) | (mask >> (4 - k))) & 15;
};

/** Always the same numbers for the same seed, so a level looks the same each time. */
export function random(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export function shuffle<T>(list: T[], rand: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export type Level = (typeof LEVELS)[number];

/**
 * Lays winding cables from the windmill to every lamp, then turns every tile to a random side.
 * `laid` is what the player starts with; `answer` is how often each tile must be turned to solve it.
 */
export function makeCables(level: Level, rand: () => number): { laid: number[]; answer: number[] } {
  const { cols, rows } = level;
  const at = (c: number, r: number) => r * cols + c;
  const joins = Array.from({ length: cols * rows }, () => 0);
  const wired = new Set<number>([at(0, level.source)]);
  joins[at(0, level.source)] |= W;

  for (const row of level.lamps) {
    const lamp = at(cols - 1, row);
    joins[lamp] |= E;
    if (wired.has(lamp)) continue;
    // Wander from the lamp until the cables that are already there are reached.
    const seen = new Set<number>([lamp]);
    const walk = (cell: number, trail: number[]): number[] | null => {
      for (const side of shuffle(SIDES, rand)) {
        const c = (cell % cols) + side.dc;
        const r = Math.floor(cell / cols) + side.dr;
        if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
        const next = at(c, r);
        if (seen.has(next)) continue;
        if (wired.has(next)) return [...trail, next];
        seen.add(next);
        const found = walk(next, [...trail, next]);
        if (found) return found;
      }
      return null;
    };
    const trail = walk(lamp, [lamp]) ?? [lamp];
    for (let i = 0; i + 1 < trail.length; i++) {
      const side = SIDES.find((sd) => trail[i + 1] === trail[i] + sd.dc + sd.dr * cols)!;
      joins[trail[i]] |= side.bit;
      joins[trail[i + 1]] |= side.back;
      wired.add(trail[i]);
    }
  }
  // Loose pieces of cable on the other tiles, then give every tile a random turn.
  const twists = joins.map(() => 1 + Math.floor(rand() * 3));
  return {
    laid: joins.map((mask, i) => turned(mask || (rand() < 0.5 ? N | S : N | E), twists[i])),
    answer: twists.map((k) => 4 - k),
  };
}

/** Which tiles the power reaches, starting at the windmill on the left. */
export function powered(level: Level, tiles: number[]): boolean[] {
  const { cols, rows } = level;
  const live = tiles.map(() => false);
  const start = level.source * cols;
  if (!(tiles[start] & W)) return live;
  const todo = [start];
  live[start] = true;
  while (todo.length) {
    const cell = todo.pop()!;
    for (const side of SIDES) {
      if (!(tiles[cell] & side.bit)) continue;
      const c = (cell % cols) + side.dc;
      const r = Math.floor(cell / cols) + side.dr;
      if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
      const next = r * cols + c;
      if (live[next] || !(tiles[next] & side.back)) continue;
      live[next] = true;
      todo.push(next);
    }
  }
  return live;
}

