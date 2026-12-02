// The garden planner's gardens and its rule, as plain data and sums (the screen is SpongePlan.tsx).
//
// A garden is a grid of paving tiles. The door of the house is above one tile of the top row, the gate to
// the street below one tile of the bottom row, and the shed stands beside one tile at the edge. The rule: you
// must be able to walk on tiles from the gate to the door and to the shed. Every other tile may be swapped for
// plants; the rain meter is full when enough of them are.

/** A place in the grid: column, row (0, 0 is top left). */
export type Cell = [number, number];
export type PlanLevel = {
  cols: number;
  rows: number;
  /** The column the door is above, and the column the gate is below. */
  door: number;
  gate: number;
  /** The shed: beside which row, and on which side of the garden. */
  shed: { row: number; side: 'left' | 'right' };
  /** A tree that stands in the garden already: its cell is neither tile nor bed, and you cannot walk there. */
  trees: Cell[];
  /** How many cells must be planted for the rain meter to be full. */
  need: number;
  /** One good plan, for the help after a second miss: the tiles to keep. */
  keep: Cell[];
};

/** Three gardens, each a little harder: bigger, the door and the gate further apart, a tree in the way. */
export const PLAN_LEVELS: PlanLevel[] = [
  { cols: 4, rows: 3, door: 1, gate: 1, shed: { row: 1, side: 'right' }, trees: [], need: 6, keep: [[1, 0], [1, 1], [1, 2], [2, 1], [3, 1]] },
  { cols: 5, rows: 4, door: 3, gate: 1, shed: { row: 2, side: 'right' }, trees: [], need: 12, keep: [[1, 3], [1, 2], [2, 2], [3, 2], [4, 2], [3, 1], [3, 0]] },
  { cols: 6, rows: 4, door: 4, gate: 1, shed: { row: 1, side: 'left' }, trees: [[2, 2]], need: 15, keep: [[1, 3], [1, 2], [1, 1], [0, 1], [2, 1], [3, 1], [4, 1], [4, 0]] },
];

export const cellKey = ([c, r]: Cell) => `${c},${r}`;
export const doorCell = (l: PlanLevel): Cell => [l.door, 0];
export const gateCell = (l: PlanLevel): Cell => [l.gate, l.rows - 1];
export const shedCell = (l: PlanLevel): Cell => [l.shed.side === 'left' ? 0 : l.cols - 1, l.shed.row];
export const isTree = (l: PlanLevel, [c, r]: Cell) => l.trees.some(([tc, tr]) => tc === c && tr === r);
/** Every cell that can be a tile or a bed. */
export const planCells = (l: PlanLevel): Cell[] => {
  const all: Cell[] = [];
  for (let r = 0; r < l.rows; r++) for (let c = 0; c < l.cols; c++) if (!isTree(l, [c, r])) all.push([c, r]);
  return all;
};

/**
 * The way over the tiles from one cell to another, as the cells to step on (both ends included), or null when
 * there is none. `green` holds the keys of the cells that are planted.
 */
export function planWalk(l: PlanLevel, green: ReadonlySet<string>, from: Cell, to: Cell): Cell[] | null {
  const open = (cell: Cell) => cell[0] >= 0 && cell[0] < l.cols && cell[1] >= 0 && cell[1] < l.rows && !isTree(l, cell) && !green.has(cellKey(cell));
  if (!open(from) || !open(to)) return null;
  const came = new Map<string, Cell | null>([[cellKey(from), null]]);
  const todo: Cell[] = [from];
  while (todo.length) {
    const at = todo.shift()!;
    if (at[0] === to[0] && at[1] === to[1]) {
      const path: Cell[] = [];
      for (let step: Cell | null = at; step; step = came.get(cellKey(step)) ?? null) path.unshift(step);
      return path;
    }
    for (const [dc, dr] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const next: Cell = [at[0] + dc, at[1] + dr];
      if (!open(next) || came.has(cellKey(next))) continue;
      came.set(cellKey(next), at);
      todo.push(next);
    }
  }
  return null;
}

/** What the plan is like now: can you reach the door and the shed from the gate, and how many cells are planted. */
export function planState(l: PlanLevel, green: ReadonlySet<string>): { door: boolean; shed: boolean; plants: number; full: boolean } {
  const door = planWalk(l, green, gateCell(l), doorCell(l)) !== null;
  const shed = planWalk(l, green, gateCell(l), shedCell(l)) !== null;
  return { door, shed, plants: green.size, full: green.size >= l.need };
}
