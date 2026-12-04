// The flower sudoku of the sponge town: plain logic, no screen (SpongeFlowers.tsx draws it).
//
// Before the plant crate is filled for a place (the square or a garden), the child sets out the plants on the
// potting table: a little grid where every flower may stand only once in each row and each column, and in
// the bigger grids also once in each block of four. Some flowers are there already; the child drags in the
// rest. Every puzzle has one answer, so a flower that does not fit can always be told why.

/** A level: how big the grid is, whether it has blocks of 2 x 2, and how many places are empty. */
export type FlowerLevel = { n: 3 | 4; blocks: boolean; open: number };
/** The levels, from easy to hard. */
export const FLOWER_LEVELS: FlowerLevel[] = [
  { n: 3, blocks: false, open: 3 },
  { n: 3, blocks: false, open: 5 },
  { n: 4, blocks: true, open: 6 },
  { n: 4, blocks: true, open: 8 },
  { n: 4, blocks: true, open: 10 },
  { n: 4, blocks: true, open: 11 },
];
/**
 * Which level each round of plants gets (four rounds: the square and three gardens, in the order you fill the
 * crate), by age (6 to 10, see src/state/age.ts): a child of six stays with three flowers, a child of ten
 * gets a real sudoku with blocks from the start.
 */
const BY_AGE: number[][] = [
  [0, 0, 1, 1],
  [0, 1, 1, 2],
  [1, 2, 2, 3],
  [2, 3, 3, 4],
  [2, 3, 4, 5],
];
/** The level of round `round` (0-3) for a player of grade `grade` (0 at six, 4 at ten). */
export const flowerLevel = (grade: number, round: number): number => {
  const row = BY_AGE[Math.max(0, Math.min(BY_AGE.length - 1, grade))];
  return row[Math.max(0, Math.min(row.length - 1, round))];
};
/** The flowers of the puzzle (pictures that exist), in four clear colours: red, blue, white, yellow. */
export const FLOWERS = ['g-poppy', 'g-cornflower', 'g-daisy', 'g-iris'];

/** A grid, row after row: a flower (0-3, an index of FLOWERS) or null where the place is still empty. */
export type FlowerGrid = (number | null)[];
/** A puzzle: the grid you start with, and its one answer. */
export type FlowerPuzzle = { level: FlowerLevel; start: FlowerGrid; answer: number[] };
/** Why a flower does not fit: there is one like it in the same row, column or block already (at `at`). */
export type Clash = { line: 'row' | 'col' | 'block'; at: number };

const shuffle = <T>(list: T[]): T[] => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** The places that share a row, a column or (with blocks) a block with place `i`, and how. */
function peers(level: FlowerLevel, i: number): { at: number; line: Clash['line'] }[] {
  const { n } = level;
  const r = Math.floor(i / n);
  const c = i % n;
  const list: { at: number; line: Clash['line'] }[] = [];
  for (let k = 0; k < n; k++) {
    if (k !== c) list.push({ at: r * n + k, line: 'row' });
    if (k !== r) list.push({ at: k * n + c, line: 'col' });
  }
  if (level.blocks) {
    const br = r - (r % 2);
    const bc = c - (c % 2);
    for (let rr = br; rr < br + 2; rr++) for (let cc = bc; cc < bc + 2; cc++) if (rr !== r && cc !== c) list.push({ at: rr * n + cc, line: 'block' });
  }
  return list;
}

/** Flower `v` at place `i`: the first flower like it that is in the way, or null when it fits. */
export function clash(level: FlowerLevel, grid: FlowerGrid, i: number, v: number): Clash | null {
  const p = peers(level, i).find((p) => grid[p.at] === v);
  return p ? { line: p.line, at: p.at } : null;
}

/** How many answers a grid has (it stops counting at 2). */
function answers(level: FlowerLevel, grid: FlowerGrid): number {
  const i = grid.indexOf(null);
  if (i < 0) return 1;
  let count = 0;
  for (let v = 0; v < level.n && count < 2; v++) {
    if (clash(level, grid, i, v)) continue;
    grid[i] = v;
    count += answers(level, grid);
    grid[i] = null;
  }
  return count;
}

/** A full grid that keeps the rules, different every time. */
function fullGrid(level: FlowerLevel): number[] {
  const { n } = level;
  // A grid that keeps the rules, then shuffled in ways that keep them: the flowers, the rows, the columns.
  const base = n === 3 ? [0, 1, 2, 1, 2, 0, 2, 0, 1] : [0, 1, 2, 3, 2, 3, 0, 1, 1, 0, 3, 2, 3, 2, 1, 0];
  const names = shuffle([...Array(n).keys()]);
  // With blocks a row stays in its band of two (and the bands may swap); without, any order will do.
  const order = (): number[] => (n === 3 ? shuffle([0, 1, 2]) : shuffle([[0, 1], [2, 3]]).flatMap((band) => shuffle(band)));
  const rows = order();
  const cols = order();
  const flip = Math.random() < 0.5;
  const out: number[] = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const [rr, cc] = flip ? [cols[c], rows[r]] : [rows[r], cols[c]];
      out.push(names[base[rr * n + cc]]);
    }
  }
  return out;
}

/** A new puzzle of a level, with exactly one answer. */
export function makePuzzle(level: FlowerLevel): FlowerPuzzle {
  for (let tries = 0; ; tries++) {
    const answer = fullGrid(level);
    const start: FlowerGrid = [...answer];
    let open = 0;
    for (const i of shuffle([...answer.keys()])) {
      if (open >= level.open) break;
      const keep = start[i];
      start[i] = null;
      if (answers(level, [...start]) === 1) open += 1;
      else start[i] = keep;
    }
    if (open >= level.open || tries > 40) return { level, start, answer };
  }
}
