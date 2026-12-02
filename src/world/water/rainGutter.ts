// The gutter run (RainScreens.tsx), as a puzzle: the wall of a house is a grid, the roof water comes down in
// one column, and sloping gutter pieces hang on the wall. Water falls straight down until it lands on a
// gutter; there it runs to the low end, and falls again from there. It never goes up. The barrel stands on
// the street: water that falls into its column fills it. A full barrel runs over through a spout on its side,
// and that water has to get to the garden the same way. Plain logic, no drawing.

/** The wall: how many columns and rows of places a gutter can hang in. Row 0 is right under the roof. */
export const COLS = 7;
export const ROWS = 7;
/** The barrel is two rows tall: this is the row of its opening. */
export const BARREL_ROW = ROWS - 2;

/** A gutter piece: which way its low end points (1 right, -1 left), and how many columns long it is. */
export type Piece = { id: string; dir: 1 | -1; len: number };
/** A piece on the wall: the column of its left end, and its row. */
export type Placed = { id: string; c: number; r: number };
/** Something sloping that is part of the house (the little roof over a window): water runs off it too. */
export type Fixed = { c: number; r: number; dir: 1 | -1; len: number };
export type Level = {
  /** The column in which the roof water comes down. */
  source: number;
  /** The barrel's column, and the side its overflow comes out (1 right, -1 left). */
  barrel: number;
  spill: 1 | -1;
  /** The garden: from which column to which. */
  garden: [number, number];
  /** Windows: two columns wide and two rows tall each (their top left place). No gutter hangs on a window. */
  windows: { c: number; r: number }[];
  fixed: Fixed[];
  /** The pieces to build with: more than are needed. */
  tray: Piece[];
  /** One way to do it (shown after a second test that went wrong). */
  answer: Placed[];
};

const piece = (id: string, dir: 1 | -1, len: number): Piece => ({ id, dir, len });

/** Three houses, each a little harder: one way, two pieces in a row, and round a little roof that sends the water the wrong way. */
export const LEVELS: Level[] = [
  {
    source: 0,
    barrel: 2,
    spill: 1,
    garden: [5, 6],
    windows: [{ c: 4, r: 1 }],
    fixed: [],
    tray: [piece('a', 1, 2), piece('b', -1, 2), piece('c', 1, 2)],
    answer: [{ id: 'a', c: 0, r: 2 }, { id: 'c', c: 3, r: 6 }],
  },
  {
    source: 6,
    barrel: 1,
    spill: 1,
    garden: [4, 5],
    windows: [{ c: 2, r: 0 }],
    fixed: [],
    tray: [piece('a', 1, 3), piece('b', -1, 2), piece('c', 1, 2), piece('d', -1, 3)],
    answer: [{ id: 'b', c: 5, r: 1 }, { id: 'd', c: 2, r: 3 }, { id: 'c', c: 2, r: 6 }],
  },
  {
    source: 3,
    barrel: 5,
    spill: -1,
    garden: [0, 1],
    windows: [{ c: 3, r: 2 }],
    fixed: [{ c: 3, r: 1, dir: -1, len: 2 }],
    tray: [piece('a', -1, 2), piece('b', 1, 3), piece('c', 1, 2), piece('d', -1, 3)],
    answer: [{ id: 'b', c: 2, r: 4 }, { id: 'd', c: 2, r: 6 }],
  },
];

/** Where a stretch of water ends: in the barrel, in the garden or on the street. */
export type Stop = 'barrel' | 'garden' | 'street';
/** A stretch of water: the points it runs along (in columns and rows, as numbers with a fraction), where it ends, and in which column. */
export type Run = { pts: [number, number][]; end: Stop; col: number; touched: boolean };

type Slope = { c: number; r: number; dir: 1 | -1; len: number };

const slopes = (level: Level, placed: Placed[]): Slope[] => [
  ...level.fixed,
  ...placed.flatMap((p) => {
    const kind = level.tray.find((t) => t.id === p.id);
    return kind ? [{ c: p.c, r: p.r, dir: kind.dir, len: kind.len }] : [];
  }),
];

/** A gutter hangs slanted within its row: its high end near the top of the row, its low end near the bottom. */
export const HIGH = 0.2;
export const LOW = 0.8;
/** How far past its low end the water lets go. */
const TIP = 0.14;

/** How high a slope is at `x` (as a row with a fraction). */
const heightAt = (s: Slope, x: number) => {
  const along = s.dir > 0 ? (x - s.c) / s.len : (s.c + s.len - x) / s.len;
  return s.r + HIGH + (LOW - HIGH) * Math.min(1, Math.max(0, along));
};

const inBarrel = (level: Level, c: number, r: number) => c === level.barrel && r >= BARREL_ROW;
const inWindow = (level: Level, c: number, r: number) => level.windows.some((w) => c >= w.c && c < w.c + 2 && r >= w.r && r < w.r + 2);

/** Water that falls in column `col` at `x`, from height `y`, looking for something to land on from row `row` down. */
function fall(level: Level, all: Slope[], pts: [number, number][], col: number, x: number, row: number): Run {
  let touched = false;
  // A run can never be longer than every slope once: a guard against going round in circles.
  for (let guard = 0; guard <= all.length + 1; guard++) {
    let landed: Slope | null = null;
    for (let r = row; r < ROWS && !landed; r++) {
      if (inBarrel(level, col, r)) {
        pts.push([x, BARREL_ROW + 0.16]);
        return { pts, end: 'barrel', col, touched };
      }
      landed = all.find((s) => s.r === r && col >= s.c && col < s.c + s.len) ?? null;
    }
    if (!landed) break;
    touched = true;
    pts.push([x, heightAt(landed, x)]);
    x = landed.dir > 0 ? landed.c + landed.len + TIP : landed.c - TIP;
    col = landed.dir > 0 ? landed.c + landed.len : landed.c - 1;
    pts.push([x, landed.r + LOW + 0.03]);
    row = landed.r + 1;
    if (col < 0 || col >= COLS) break;
  }
  pts.push([x, ROWS]);
  const c = Math.min(COLS - 1, Math.max(0, col));
  return { pts, end: c >= level.garden[0] && c <= level.garden[1] ? 'garden' : 'street', col: c, touched };
}

/** The roof water, from the gutter under the roof down. */
export function fromRoof(level: Level, placed: Placed[]): Run {
  const x = level.source + 0.5;
  return fall(level, slopes(level, placed), [[x, -0.12]], level.source, x, 0);
}

/** What runs over when the barrel is full: out of the spout on its side, and down. */
export function fromBarrel(level: Level, placed: Placed[]): Run {
  const b = level.barrel;
  const y = BARREL_ROW + 0.34;
  const [x0, x1] = level.spill > 0 ? [b + 0.9, b + 1.22] : [b + 0.1, b - 0.22];
  return fall(level, slopes(level, placed), [[x0, y], [x1, y + 0.06]], b + level.spill, x1, BARREL_ROW + 1);
}

/** The places a piece would take up at (c, r), and where its water would let go. */
export function fits(level: Level, placed: Placed[], kind: Piece, c: number, r: number): boolean {
  if (r < 0 || r >= ROWS || c < 0 || c + kind.len > COLS) return false;
  const out = kind.dir > 0 ? c + kind.len : c - 1;
  // Its water must come down next to the wall's edge at the latest, and not against the side of the barrel.
  if (out < 0 || out >= COLS || inBarrel(level, out, r)) return false;
  const taken = slopes(level, placed.filter((p) => p.id !== kind.id));
  for (let k = c; k < c + kind.len; k++) {
    if (inBarrel(level, k, r) || inWindow(level, k, r)) return false;
    if (taken.some((s) => s.r === r && k >= s.c && k < s.c + s.len)) return false;
  }
  return true;
}

/** The place nearest to (c, r) where the piece can hang, if there is one close by. */
export function nearestFit(level: Level, placed: Placed[], kind: Piece, c: number, r: number): { c: number; r: number } | null {
  let best: { c: number; r: number } | null = null;
  let least = Infinity;
  for (let rr = 0; rr < ROWS; rr++) {
    for (let cc = 0; cc + kind.len <= COLS; cc++) {
      if (!fits(level, placed, kind, cc, rr)) continue;
      const far = Math.abs(cc - c) + Math.abs(rr - r) * 1.2;
      if (far < least) [best, least] = [{ c: cc, r: rr }, far];
    }
  }
  return least <= 1.3 ? best : null;
}

/** How a test ends: 'drain' no gutter caught the water and it went where it always went. */
export type Outcome = 'drain' | 'street' | 'past' | 'spill' | 'right';
export function outcome(level: Level, placed: Placed[]): { roof: Run; over: Run | null; result: Outcome } {
  const roof = fromRoof(level, placed);
  if (roof.end !== 'barrel') {
    const bare = placed.length ? fromRoof(level, []) : roof;
    const same = bare.col === roof.col && bare.pts.length === roof.pts.length;
    return { roof, over: null, result: roof.end === 'garden' ? 'past' : same ? 'drain' : 'street' };
  }
  const over = fromBarrel(level, placed);
  return { roof, over, result: over.end === 'garden' ? 'right' : 'spill' };
}
