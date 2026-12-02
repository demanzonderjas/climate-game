// The rules of the two grid puzzles, without any screen code, so they can be tested:
//   route  walk from the start past every stop to the goal, in as few steps as allowed
//   slide  slide over ice: you only stop against a block, the edge, or on the goal

export type Grid = { cols: number; rows: number; walls: boolean[]; start: number; goal: number; stops: number[] };

/** Reads a level from text rows: S start, G goal, o stop, # wall, . free. */
export function parse(rows: string[]): Grid {
  const cols = rows[0].length;
  const grid: Grid = { cols, rows: rows.length, walls: [], start: 0, goal: 0, stops: [] };
  rows.forEach((row, r) =>
    [...row].forEach((ch, c) => {
      const i = r * cols + c;
      grid.walls.push(ch === '#');
      if (ch === 'S') grid.start = i;
      if (ch === 'G') grid.goal = i;
      if (ch === 'o') grid.stops.push(i);
    }),
  );
  return grid;
}

export const DIRS = [
  { dc: 0, dr: -1 },
  { dc: 1, dr: 0 },
  { dc: 0, dr: 1 },
  { dc: -1, dr: 0 },
];

/** The cell next to `cell` in a direction, or -1 when that is off the board or a wall. */
export function step(grid: Grid, cell: number, dir: number): number {
  const c = (cell % grid.cols) + DIRS[dir].dc;
  const r = Math.floor(cell / grid.cols) + DIRS[dir].dr;
  if (c < 0 || r < 0 || c >= grid.cols || r >= grid.rows) return -1;
  const next = r * grid.cols + c;
  return grid.walls[next] ? -1 : next;
}

export function neighbours(grid: Grid, a: number, b: number): boolean {
  return [0, 1, 2, 3].some((dir) => step(grid, a, dir) === b);
}

/** route: is this walk a solution? It must end on the goal with every stop visited. */
export function routeSolved(grid: Grid, walk: number[], max: number): boolean {
  return walk[walk.length - 1] === grid.goal && grid.stops.every((stop) => walk.includes(stop)) && walk.length - 1 <= max;
}

/**
 * route: the fewest steps of a walk that visits every stop and ends on the goal, or -1.
 * A walk never crosses itself (stepping back on it rubs it out), so this tries every such walk.
 */
export function routeBest(grid: Grid): number {
  let best = -1;
  const on = grid.walls.map(() => false);
  const go = (cell: number, steps: number, got: number) => {
    if (best >= 0 && steps >= best) return;
    if (cell === grid.goal) {
      if (got === grid.stops.length) best = steps;
      return; // the walk ends on the goal
    }
    for (let dir = 0; dir < 4; dir++) {
      const to = step(grid, cell, dir);
      if (to < 0 || on[to]) continue;
      on[to] = true;
      go(to, steps + 1, got + (grid.stops.includes(to) ? 1 : 0));
      on[to] = false;
    }
  };
  on[grid.start] = true;
  go(grid.start, 0, 0);
  return best;
}

/**
 * route: a hint for a walk that is under way. The square to drive to next on a shortest way to finish,
 * 'back' when no way from here fits in the steps that are left (drive back first), or null when solved.
 */
export function routeHint(grid: Grid, walk: number[], max: number): number | 'back' | null {
  if (routeSolved(grid, walk, max)) return null;
  const at = walk[walk.length - 1];
  if (at === grid.goal) return 'back';
  const on = grid.walls.map((_, i) => walk.includes(i));
  let best = -1;
  let first = -1;
  const go = (cell: number, steps: number, got: number, start: number) => {
    if (steps > max || (best >= 0 && steps >= best)) return;
    if (cell === grid.goal) {
      if (got === grid.stops.length) {
        best = steps;
        first = start;
      }
      return;
    }
    for (let dir = 0; dir < 4; dir++) {
      const to = step(grid, cell, dir);
      if (to < 0 || on[to]) continue;
      on[to] = true;
      go(to, steps + 1, got + (grid.stops.includes(to) ? 1 : 0), start < 0 ? to : start);
      on[to] = false;
    }
  };
  go(at, walk.length - 1, grid.stops.filter((s) => walk.includes(s)).length, -1);
  return best >= 0 ? first : 'back';
}

/** slide: where you end up when you push off in a direction. */
export function slide(grid: Grid, cell: number, dir: number): number {
  let at = cell;
  for (;;) {
    const next = step(grid, at, dir);
    if (next < 0) return at;
    at = next;
    if (at === grid.goal) return at;
  }
}

/** slide: the fewest pushes that end on the goal, or -1. */
export function slideBest(grid: Grid): number {
  const seen = new Set<number>([grid.start]);
  let frontier = [grid.start];
  for (let moves = 0; frontier.length; moves++) {
    const next: number[] = [];
    for (const cell of frontier) {
      if (cell === grid.goal) return moves;
      for (let dir = 0; dir < 4; dir++) {
        const to = slide(grid, cell, dir);
        if (seen.has(to)) continue;
        seen.add(to);
        next.push(to);
      }
    }
    frontier = next;
  }
  return -1;
}
