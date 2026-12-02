import type { Look } from './draw';
import type { Roads } from './isles/types';
import { ROAD, WALK, type Person, type Traffic } from './traffic';

// People who walk around town (Stadseiland): over the pavement, round and round a block. Now and
// then someone crosses the street, always at a crossing: at a zebra crossing, or at the lights,
// where they press the button and wait for the green man. Cars stop for them (they are people to the
// traffic). Walk by and someone may say hello.

const SIDE = ROAD + WALK / 2; // from the middle of a street to where people walk
type Rect = [number, number, number, number];

/** A place on a block's pavement where a crossing starts, and where it leads. */
type Curb = { t: number; key: string; walk: number; to: [number, number] };

export type Walker = {
  id: number;
  kind: 'kid' | 'adult' | 'old';
  look: Look;
  scale: number;
  loop: number;
  t: number;
  dir: 1 | -1;
  speed: number;
  mode: 'walk' | 'wait' | 'cross';
  to: [number, number] | null;
  walkLight: number; // the crossing with lights being waited for, or -1
  waited: number;
  crossed: Map<string, number>; // crossing -> when it was last crossed (or passed by)
  x: number;
  y: number;
  mx: number;
  my: number;
  phase: number;
  moving: boolean;
  alpha: number;
  going: boolean;
  said: number;
  say: string;
  sayUntil: number;
};

const SKIN = ['#ffd9bd', '#f6cfae', '#e8b48a', '#d99a66', '#a8714a', '#7a4a2c'];
const HAIR = ['#2b1d14', '#6b3f22', '#b0483a', '#f2c94c', '#1f1611', '#8a5a2b'];
const SHIRT = ['#ff6b5e', '#4ec3ff', '#7bd389', '#ffd23f', '#9b6fd6', '#ff9a3d', '#19a7a0', '#ffffff', '#3b4f7a'];
const PANTS = ['#3b4f7a', '#55698a', '#2f6fd0', '#6b4f9a', '#5a3825', '#2b2f3a'];
const SHOES = ['#ffffff', '#2b1d14', '#ff6b5e', '#55698a'];
const CUTS = ['short', 'long', 'curls', 'tails', 'curly', 'bun', 'spiky', 'buzz', 'mop'] as const;

/** Somebody random but always the same for the same number: a kid, a grown-up or a grandparent. */
export function randomLook(seed: number, kind: 'kid' | 'adult' | 'old' | 'cyclist'): Look {
  let n = seed * 9301 + 49297;
  const pick = <T,>(list: readonly T[]): T => {
    n = (n * 16807) % 2147483647;
    return list[n % list.length];
  };
  const look: Look = {
    skin: pick(SKIN),
    hair: kind === 'old' ? pick(['#cfd3dc', '#e6e8ee', '#b9bec9']) : pick(HAIR),
    shirt: pick(SHIRT),
    pants: pick(PANTS),
    shoes: pick(SHOES),
    cut: pick(CUTS),
    body: kind === 'kid' ? 'kid' : 'adult',
    // Mostly a T-shirt and trousers, now and then something else.
    top: pick([undefined, undefined, undefined, 'stripes', 'hoodie', 'raincoat', 'coat'] as const),
    bottom: pick([undefined, undefined, undefined, 'shorts', 'skirt', kind === 'kid' ? 'shorts' : 'overalls'] as const),
  };
  if (kind === 'old') look.glasses = pick([true, true, false]);
  else if (pick([0, 0, 0, 1]) === 1) look.glasses = true;
  if (kind === 'kid' && pick([0, 1]) === 1) look.pack = pick(SHIRT);
  if (kind === 'adult' && pick([0, 0, 1]) === 1) {
    look.hat = 'cap';
    look.cap = pick(SHIRT);
  }
  if (kind === 'old' && pick([0, 1]) === 1) {
    look.hat = 'straw';
    look.cap = '#e9c46a';
  }
  if (kind === 'cyclist') {
    look.hat = 'helmet';
    look.cap = pick(['#ff6b5e', '#4ec3ff', '#7bd389', '#ff9a3d', '#9b6fd6']);
  }
  return look;
}

export class Walkers {
  list: Walker[] = [];
  private loops: Rect[] = [];
  private curbs: Curb[][] = [];
  private nextId = 1;
  private rnd: () => number;

  constructor(roads: Roads) {
    let seed = 4242;
    this.rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const xs = [...new Set(roads.nodes.map((n) => n[0]))].sort((a, b) => a - b);
    const ys = [...new Set(roads.nodes.map((n) => n[1]))].sort((a, b) => a - b);
    // The pavement round every block, and round the whole town.
    const has = (a: number, b: number) => roads.edges.some(([p, q]) => (p === a && q === b) || (p === b && q === a));
    const node = (x: number, y: number) => roads.nodes.findIndex((n) => n[0] === x && n[1] === y);
    for (let j = 0; j + 1 < ys.length; j++) {
      // A block runs from one street along y to the next one that is really there.
      let i = 0;
      while (i + 1 < xs.length) {
        let k = i + 1;
        while (k < xs.length && !(has(node(xs[k], ys[j]), node(xs[k], ys[j + 1])))) k++;
        if (k >= xs.length) break;
        this.loops.push([xs[i] + SIDE, ys[j] + SIDE, xs[k] - SIDE, ys[j + 1] - SIDE]);
        i = k;
      }
    }
    this.loops.push([xs[0] - SIDE, ys[0] - SIDE, xs[xs.length - 1] + SIDE, ys[ys.length - 1] + SIDE]);
    this.curbs = this.loops.map(() => []);
    const add = (key: string, walk: number, edge: number, at: number) => {
      const [a, b] = roads.edges[edge];
      const alongX = roads.nodes[a][1] === roads.nodes[b][1];
      const [cx, cy] = alongX ? [at, roads.nodes[a][1]] : [roads.nodes[a][0], at];
      const ends: [number, number][] = alongX ? [[cx, cy - SIDE], [cx, cy + SIDE]] : [[cx - SIDE, cy], [cx + SIDE, cy]];
      ends.forEach((p, k) => {
        const loop = this.loopAt(p[0], p[1]);
        if (loop >= 0) this.curbs[loop].push({ t: this.tOf(loop, p[0], p[1]), key, walk, to: ends[1 - k] });
      });
    };
    roads.zebras.forEach((z, i) => add(`z${i}`, -1, z.edge, z.at));
    roads.walks.forEach((w, i) => add(`w${i}`, i, w.edge, w.at));
  }

  private size(loop: number) {
    const [x0, y0, x1, y1] = this.loops[loop];
    return { w: x1 - x0, h: y1 - y0, around: 2 * (x1 - x0 + y1 - y0) };
  }

  private pointAt(loop: number, t: number): [number, number] {
    const [x0, y0, x1, y1] = this.loops[loop];
    const { w, h, around } = this.size(loop);
    const u = ((t % around) + around) % around;
    if (u < w) return [x0 + u, y0];
    if (u < w + h) return [x1, y0 + u - w];
    if (u < 2 * w + h) return [x1 - (u - w - h), y1];
    return [x0, y1 - (u - 2 * w - h)];
  }

  private tOf(loop: number, x: number, y: number): number {
    const [x0, y0, x1, y1] = this.loops[loop];
    const { w, h } = this.size(loop);
    if (Math.abs(y - y0) < 5) return x - x0;
    if (Math.abs(x - x1) < 5) return w + (y - y0);
    if (Math.abs(y - y1) < 5) return w + h + (x1 - x);
    return 2 * w + h + (y1 - y);
  }

  private loopAt(x: number, y: number): number {
    return this.loops.findIndex(([x0, y0, x1, y1]) => {
      const inX = x > x0 - 5 && x < x1 + 5;
      const inY = y > y0 - 5 && y < y1 + 5;
      return (inX && (Math.abs(y - y0) < 5 || Math.abs(y - y1) < 5)) || (inY && (Math.abs(x - x0) < 5 || Math.abs(x - x1) < 5));
    });
  }

  /** As many people as this, coming in (faded) somewhere away from the player, or walking off. */
  setCount(n: number) {
    const here = this.list.filter((w) => !w.going);
    here.slice(n).forEach((w) => (w.going = true));
    for (let i = here.length; i < n; i++) this.spawn();
  }

  private spawn() {
    const id = this.nextId++;
    const r = this.rnd();
    const kind = r < 0.35 ? 'kid' : r < 0.8 ? 'adult' : 'old';
    const loop = Math.floor(this.rnd() * this.loops.length);
    const t = this.rnd() * this.size(loop).around;
    const [x, y] = this.pointAt(loop, t);
    this.list.push({
      // Grown-ups have a taller body of their own (doll.ts), so nobody is scaled up.
      id, kind, look: randomLook(id * 7 + 3, kind), scale: 1, loop, t, dir: this.rnd() < 0.5 ? 1 : -1,
      speed: kind === 'old' ? 38 : kind === 'kid' ? 62 : 52, mode: 'walk', to: null, walkLight: -1, waited: 0,
      crossed: new Map(), x, y, mx: 0, my: 0, phase: this.rnd() * 6, moving: false, alpha: 0, going: false,
      said: -99, say: '', sayUntil: 0,
    });
  }

  people(): Person[] {
    return this.list.filter((w) => w.alpha > 0.3).map((w) => ({ x: w.x, y: w.y }));
  }

  /** `hold`: people who stand still and look at the player (talking with them, or about to). */
  update(dt: number, now: number, traffic: Traffic, player: { x: number; y: number }, greet: () => string, hold = new Set<number>()) {
    for (const w of this.list) {
      w.alpha = w.going ? Math.max(0, w.alpha - dt * 1.2) : Math.min(1, w.alpha + dt * 1.2);
      if (hold.has(w.id) && w.mode !== 'cross') {
        w.moving = false;
        w.mx = player.x - w.x;
        w.my = player.y - w.y;
        continue;
      }
      const fx = w.x;
      const fy = w.y;
      // Do not walk into the player: wait a moment.
      const ahead = w.mode === 'walk' ? this.pointAt(w.loop, w.t + w.dir * 20) : w.to ?? [w.x, w.y];
      const blocked = Math.hypot(ahead[0] - player.x, ahead[1] - player.y) < 26;
      if (w.mode === 'walk' && !blocked) {
        const step = w.speed * dt * w.dir;
        const from = w.t;
        w.t += step;
        const { around } = this.size(w.loop);
        // Passing a crossing: now and then go over.
        for (const c of this.curbs[w.loop]) {
          const rel = (((c.t - from) * w.dir) % around + around) % around;
          if (rel > Math.abs(step)) continue;
          const last = w.crossed.get(c.key) ?? -99;
          w.crossed.set(c.key, now);
          if (now - last < 25 || this.rnd() > 0.45 || w.going) continue;
          [w.x, w.y] = this.pointAt(w.loop, c.t);
          w.t = c.t;
          w.to = c.to;
          w.walkLight = c.walk;
          w.waited = 0;
          w.mode = c.walk >= 0 && !traffic.walkGreen(c.walk) ? 'wait' : 'cross';
          break;
        }
        if (w.mode === 'walk') [w.x, w.y] = this.pointAt(w.loop, w.t);
      } else if (w.mode === 'wait') {
        // At the lights: press the button, wait for the green man.
        w.waited += dt;
        if (w.waited > 0.8 && w.waited - dt <= 0.8) traffic.press(w.walkLight);
        if (traffic.walkGreen(w.walkLight)) w.mode = 'cross';
      } else if (w.mode === 'cross' && !blocked && w.to) {
        const [tx, ty] = w.to;
        const d = Math.hypot(tx - w.x, ty - w.y);
        const step = w.speed * 1.15 * dt; // a bit quicker over the street
        if (d <= step) {
          w.x = tx;
          w.y = ty;
          const loop = this.loopAt(tx, ty);
          if (loop >= 0) {
            w.loop = loop;
            w.t = this.tOf(loop, tx, ty);
          }
          w.mode = 'walk';
          w.to = null;
          w.dir = this.rnd() < 0.5 ? 1 : -1;
        } else {
          w.x += ((tx - w.x) / d) * step;
          w.y += ((ty - w.y) / d) * step;
        }
      }
      const mx = w.x - fx;
      const my = w.y - fy;
      w.moving = Math.hypot(mx, my) > 0.01;
      if (w.moving) {
        w.mx = mx;
        w.my = my;
        w.phase += dt * w.speed * 0.17;
      } else if (w.mode === 'wait' && w.to) {
        // Waiting: looking across the street.
        w.mx = w.to[0] - w.x;
        w.my = w.to[1] - w.y;
      }
      // Walk by and someone says hello, now and then.
      if (!w.going && now - w.said > 30 && Math.hypot(w.x - player.x, w.y - player.y) < 90 && this.rnd() < dt * 1.5) {
        w.said = now;
        w.say = greet();
        w.sayUntil = now + 2;
      }
    }
    this.list = this.list.filter((w) => !(w.going && w.alpha <= 0));
  }
}
