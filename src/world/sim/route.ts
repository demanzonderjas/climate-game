// Finding a way on foot: plain simulation, no drawing and no engine. The engine asks it with what it knows
// of the island (see Engine.route); tests ask it with a made-up one (route.test.ts).

const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(bx - ax, by - ay);

export type Pt = [number, number];

/** What the way finder needs to know of the world. */
export type RouteWorld = {
  /** The size of the island. */
  w: number;
  h: number;
  /** Can the player stand at (x, y), with `room` to spare around them (negative: a little less)? */
  standable(x: number, y: number, room: number): boolean;
  /** Is there ground at (x, y) at all (not the sea)? */
  walkable(x: number, y: number): boolean;
  /** How much more than usual it costs to walk over (x, y): 0 for plain ground. */
  stepCost(x: number, y: number): number;
};

/** The island as squares of this size. */
const C = 20;
/** How many squares out of sight in a row the corner finder looks past (see findRoute). */
const PAST = 6;

/**
 * The squares still to look at, the one with the lowest score on top (a binary heap). A square whose score
 * drops is pushed again; the old entry is skipped when it comes up, as the square is done by then.
 */
class Heap {
  private items: number[] = [];
  constructor(private readonly score: Float32Array) {}

  get size() {
    return this.items.length;
  }

  push(k: number) {
    const a = this.items;
    const s = this.score;
    a.push(k);
    let i = a.length - 1;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (s[a[up]] <= s[k]) break;
      a[i] = a[up];
      i = up;
    }
    a[i] = k;
  }

  pop(): number {
    const a = this.items;
    const s = this.score;
    const top = a[0];
    const last = a.pop()!;
    if (a.length) {
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        if (l >= a.length) break;
        const c = l + 1 < a.length && s[a[l + 1]] < s[a[l]] ? l + 1 : l;
        if (s[a[c]] >= s[last]) break;
        a[i] = a[c];
        i = c;
      }
      a[i] = last;
    }
    return top;
  }
}

/**
 * A way to walk from (fx, fy) to (tx, ty) around everything that stands in between: the corners to pass, in
 * order (none when the way is clear). When the place itself cannot be stood on (a thing you bump into, the
 * sea), it leads as near to it as the player can get.
 */
export function findRoute(world: RouteWorld, fx: number, fy: number, tx: number, ty: number): Pt[] {
  const W = Math.ceil(world.w / C);
  const H = Math.ceil(world.h / C);
  const free = (x: number, y: number, room: number) => world.standable(x, y, room);
  /** Nothing in the way on the straight line between two places, with some room on both sides of it. */
  const clear = (ax: number, ay: number, bx: number, by: number) => {
    const len = dist(ax, ay, bx, by);
    const n = Math.ceil(len / 8);
    const sx = (-(by - ay) / (len || 1)) * 8;
    const sy = ((bx - ax) / (len || 1)) * 8;
    const from = world.stepCost(ax, ay);
    for (let k = 1; k < n; k++) {
      const x = ax + ((bx - ax) * k) / n;
      const y = ay + ((by - ay) * k) / n;
      if (!free(x, y, -1) || !free(x + sx, y + sy, -1) || !free(x - sx, y - sy, -1)) return false;
      // Not straight over ground that costs extra (a street away from a crossing).
      if (world.stepCost(x, y) > from) return false;
    }
    return true;
  };
  if (free(tx, ty, -1) && clear(fx, fy, tx, ty)) return [];

  const mid = (k: number): Pt => [(k % W) * C + C / 2, Math.floor(k / W) * C + C / 2];
  const far = (k: number) => dist(...mid(k), tx, ty);
  const start = Math.min(H - 1, Math.max(0, Math.floor(fy / C))) * W + Math.min(W - 1, Math.max(0, Math.floor(fx / C)));
  // A square counts when there is ground all round its middle too (`M`): otherwise a way over a narrow bridge
  // runs along its very edge, one step slips off into the water, and the player is stuck at the end of the
  // bridge. Only when that finds no way at all (standing in a nook by the water) do edge squares count.
  const search = (M: number) => {
    const state = new Uint8Array(W * H); // per square: 0 not looked at yet, 1 free to stand on, 2 not
    const ground = (x: number, y: number) => world.walkable(x - M, y) && world.walkable(x + M, y) && world.walkable(x, y - M) && world.walkable(x, y + M);
    const open = (i: number, j: number) => {
      if (i < 0 || j < 0 || i >= W || j >= H) return false;
      const k = j * W + i;
      if (!state[k]) state[k] = free(...mid(k), 3) && (!M || ground(...mid(k))) ? 1 : 2;
      return state[k] === 1;
    };
    state[start] = 1;

    // A thing stands on its own place: getting to the nearest free square beside it is as good as it gets.
    const ti = Math.floor(tx / C);
    const tj = Math.floor(ty / C);
    let enough = C * 0.75;
    if (!open(ti, tj)) {
      let beside = Infinity;
      for (let j = tj - 5; j <= tj + 5; j++) for (let i = ti - 5; i <= ti + 5; i++) if (open(i, j)) beside = Math.min(beside, far(j * W + i));
      // No free square anywhere near (far out at sea): then the nearest one the search can find will do.
      enough = beside === Infinity ? 0 : beside + 1;
    }

    // The shortest way over the free squares (A*), from where the player stands.
    const cost = new Float32Array(W * H).fill(Infinity);
    const score = new Float32Array(W * H);
    const from = new Int32Array(W * H).fill(-1);
    const done = new Uint8Array(W * H);
    const queue = new Heap(score);
    cost[start] = 0;
    score[start] = far(start);
    queue.push(start);
    let end = start;
    while (queue.size) {
      const k = queue.pop();
      if (done[k]) continue;
      done[k] = 1;
      if (far(k) < far(end)) end = k;
      if (far(k) <= enough) break;
      const i = k % W;
      const j = (k - i) / W;
      for (let dj = -1; dj <= 1; dj++) {
        for (let di = -1; di <= 1; di++) {
          if ((!di && !dj) || !open(i + di, j + dj)) continue;
          // Not diagonally past a corner.
          if (di && dj && (!open(i + di, j) || !open(i, j + dj))) continue;
          const next = (j + dj) * W + i + di;
          const c = cost[k] + (di && dj ? 1.414 : 1) * C * (1 + world.stepCost(...mid(next)));
          if (c >= cost[next]) continue;
          cost[next] = c;
          score[next] = c + far(next);
          from[next] = k;
          queue.push(next);
        }
      }
    }
    return { end, from };
  };
  let { end, from } = search(8);
  if (end === start) ({ end, from } = search(0));

  const squares: Pt[] = [];
  for (let k = end; k !== start && k >= 0; k = from[k]) squares.unshift(mid(k));
  // Keep only the corners: skip ahead to the furthest square that can be walked to in a straight line. What can
  // be seen from a corner is nearly always one unbroken stretch of the way, so its end is found in big steps
  // (twice as far each time, then halving back), and then a few squares past it are tried too, as the way may
  // come into sight again beyond a post.
  const way: Pt[] = [];
  let at: Pt = [fx, fy];
  const seen = (m: number) => clear(at[0], at[1], squares[m][0], squares[m][1]);
  for (let n = 0; n < squares.length; n++) {
    let next = n;
    let step = 1;
    while (next + step < squares.length && seen(next + step)) {
      next += step;
      step *= 2;
    }
    for (step >>= 1; step >= 1; step >>= 1) if (next + step < squares.length && seen(next + step)) next += step;
    for (let m = next + 1, misses = 0; m < squares.length && misses <= PAST; m++) {
      if (seen(m)) {
        next = m;
        misses = 0;
      } else misses++;
    }
    at = squares[next];
    way.push(at);
    n = next;
  }
  // The last corner is not needed when the place itself is in plain sight from the one before.
  const before = way[way.length - 2] ?? [fx, fy];
  if (way.length && free(tx, ty, -1) && clear(before[0], before[1], tx, ty)) way.pop();
  return way;
}

/** A way round being walked while the stick is held (see steerAround). */
export type JoyWay = { ang: number; at: number; path: Pt[] };

/** How far the way round may go back against the stick, at most. */
const BACK = 90;

/**
 * Holding down to walk in a direction (ux, uy) from (px, py): when something stands right in front, go around
 * it the way a tap would, toward a place a little further along that direction. Returns the direction to walk
 * in and the way round to keep for the next frame.
 *
 * `way` is the way round from the frame before, `time` the game's clock, `rest` how long the player has stood
 * still, `route` finds a way to a place (Engine.route).
 */
export function steerAround(
  world: Pick<RouteWorld, 'standable'>,
  px: number,
  py: number,
  ux: number,
  uy: number,
  way: JoyWay | null,
  time: number,
  rest: number,
  route: (tx: number, ty: number) => Pt[],
): { dir: Pt; way: JoyWay | null } {
  const open = (d: number) => {
    for (let s = 8; s <= d; s += 8) if (!world.standable(px + ux * s, py + uy * s, -1)) return false;
    return true;
  };
  const ang = Math.atan2(uy, ux);
  let w = way;
  if (w) {
    while (w.path.length && dist(px, py, w.path[0][0], w.path[0][1]) < 8) w.path.shift();
    const turned = Math.abs(Math.atan2(Math.sin(ang - w.ang), Math.cos(ang - w.ang)));
    // A new look when the stick turns, the way is walked, the player stands still against something, or
    // now and then (in case it got stuck).
    const blocked = rest > 0.25 && time - w.at > 0.3;
    if (turned > 0.45 || !w.path.length || blocked || time - w.at > (w.path.length ? 1.2 : 0.5)) w = null;
  }
  // Nothing in the way for a good stretch, and no way round being walked: straight on. (A way round is
  // walked to its end: halfway round a post the way ahead may look clear, but it leads back into the water.)
  if (!w && open(100)) return { dir: [ux, uy], way: null };
  if (!w) {
    w = { ang, at: time, path: [] };
    // Places ahead to walk to: straight on first, then a little to either side, then further to the side.
    // A place in the water or in a thing does not count, so the one beside it (over the bridge, round the
    // fence) gets its turn. The best is the one that gets the player furthest along the stick for the way walked.
    let best = 0;
    for (const turn of [0, 0.35, -0.35, 0.7, -0.7]) {
      const cx = Math.cos(ang + turn);
      const cy = Math.sin(ang + turn);
      for (const far of [220, 150, 90]) {
        const tx = px + cx * far;
        const ty = py + cy * far;
        if (!world.standable(tx, ty, 0)) continue;
        const path: Pt[] = [...route(tx, ty), [tx, ty]];
        let len = 0;
        let at: Pt = [px, py];
        for (const q of path) {
          len += dist(at[0], at[1], q[0], q[1]);
          at = q;
        }
        // A long way back round is not what the player means (a bridge a little to the side is fine), and nor
        // is one that first goes far back against the stick (a step back round a post is fine).
        if (len > far * 2.5 + 150) continue;
        if (path.some(([qx, qy]) => (qx - px) * ux + (qy - py) * uy < -BACK)) continue;
        const gain = ((tx - px) * ux + (ty - py) * uy) / (len || 1);
        if (gain > best) {
          best = gain;
          w.path = path;
        }
        break;
      }
      // Straight on and easy (hardly longer than a straight line): no need to look to the sides.
      if (best > 0.8) break;
    }
  }
  const next = w.path[0];
  if (!next) return { dir: [ux, uy], way: w };
  const d = dist(px, py, next[0], next[1]) || 1;
  // The way never goes more than BACK against the stick (see above), so it may be followed even where it
  // turns right round for a moment.
  return { dir: [(next[0] - px) / d, (next[1] - py) / d], way: w };
}
