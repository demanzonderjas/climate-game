// The skating race on IJseiland's frozen lake: plain logic, no React and no drawing (see Race.tsx; named apart from it so the two never clash on a disk that ignores case).
//
// Four tracks, each harder than the one before: an easy oval, a bean, a lake with a hairpin and the
// final with every kind of bend. On every track the kid races three polar animals that each skate
// their own way: the arctic fox is nimble in bends but slow on straights, the seal slides fast on
// straights but goes wide in bends, the polar bear is strong and steady and shoves others aside.
//
// The kid pushes off by itself in a steady rhythm on every track; you steer towards where you point and
// use what you pick up. Each time you just lost a track the animals skate a little slower there.
// Kart-racer fun of our own: boost lanes of black ice, things to pick up (snowflake, snowball, cold wind,
// fish), slipstream behind others, thin ice that cracks and breaks (more of it when the island is less
// healthy) and a gentle catch-up so every child can have a close race.

export type Kind = 'kid' | 'fox' | 'seal' | 'bear';
export type Item = 'flake' | 'ball' | 'wind' | 'fish';

export const LAPS = 3;
/** Half the width of the track, in world units. */
export const HALF = 150;
/** Beyond this from the middle of the track there is a snow bank you cannot pass. */
const BANK = HALF + 130;
/**
 * The flags stand at HALF + 26. The ice stays smooth until a little past them, so brushing past a
 * flag never feels like hitting it; further out the snow slows you down gently, more the deeper in.
 */
const ROUGH_FROM = HALF + 50;
const ROUGH_FULL = HALF + 120;
/** How many races (tracks) there are. */
export const RACES = 4;

export type Pt = { x: number; y: number };

/** A track: the middle line as samples a few units apart, all the way round. */
export type Track = {
  /** Samples of the middle line. */
  pts: Pt[];
  /** Unit direction of travel at each sample. */
  tan: Pt[];
  /** Arc length at each sample. */
  at: number[];
  /** Length of one lap. */
  len: number;
  /** How much the track bends over the next stretch at each sample (0 straight .. 1 sharp), and which way (+1 right, -1 left). */
  bend: number[];
  turn: number[];
  /** Size of the world around it. */
  w: number;
  h: number;
};

/** The middle lines of the four tracks, as a few control points (clockwise on screen). */
const SHAPES: Pt[][] = [
  // 0: a big easy oval.
  [
    { x: 700, y: 500 }, { x: 1300, y: 430 }, { x: 1900, y: 500 }, { x: 2250, y: 850 },
    { x: 1900, y: 1200 }, { x: 1300, y: 1270 }, { x: 700, y: 1200 }, { x: 350, y: 850 },
  ],
  // 1: a bean: one bend inwards.
  [
    { x: 600, y: 450 }, { x: 1350, y: 380 }, { x: 2100, y: 450 }, { x: 2400, y: 850 },
    { x: 2150, y: 1300 }, { x: 1650, y: 1350 }, { x: 1350, y: 1080 }, { x: 1050, y: 1350 },
    { x: 550, y: 1300 }, { x: 300, y: 850 },
  ],
  // 2: a long lake with a hairpin at the bottom.
  [
    { x: 500, y: 400 }, { x: 1300, y: 330 }, { x: 2150, y: 400 }, { x: 2450, y: 800 },
    { x: 2150, y: 1150 }, { x: 1600, y: 1050 }, { x: 1250, y: 1250 }, { x: 1450, y: 1580 },
    { x: 1000, y: 1780 }, { x: 450, y: 1650 }, { x: 280, y: 1100 },
  ],
  // 3: the final: a snake of bends.
  [
    { x: 500, y: 380 }, { x: 1100, y: 330 }, { x: 1500, y: 600 }, { x: 1950, y: 350 },
    { x: 2550, y: 450 }, { x: 2700, y: 950 }, { x: 2350, y: 1300 }, { x: 2600, y: 1700 },
    { x: 2100, y: 1950 }, { x: 1550, y: 1750 }, { x: 1100, y: 1950 }, { x: 550, y: 1800 },
    { x: 650, y: 1300 }, { x: 300, y: 900 },
  ],
];

const STEP = 10;

/** A smooth closed curve through the control points (Catmull-Rom), sampled every STEP units. */
export function makeTrack(n: number): Track {
  const c = SHAPES[Math.max(0, Math.min(SHAPES.length - 1, n))];
  const fine: Pt[] = [];
  for (let i = 0; i < c.length; i++) {
    const p0 = c[(i - 1 + c.length) % c.length], p1 = c[i], p2 = c[(i + 1) % c.length], p3 = c[(i + 2) % c.length];
    for (let k = 0; k < 60; k++) {
      const t = k / 60, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, cc: number, d: number) =>
        0.5 * (2 * b + (-a + cc) * t + (2 * a - 5 * b + 4 * cc - d) * t2 + (-a + 3 * b - 3 * cc + d) * t3);
      fine.push({ x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y) });
    }
  }
  // Resample evenly.
  const pts: Pt[] = [fine[0]];
  let carry = 0;
  for (let i = 1; i <= fine.length; i++) {
    const a = fine[i - 1], b = fine[i % fine.length];
    let d = Math.hypot(b.x - a.x, b.y - a.y);
    let from = a;
    while (carry + d >= STEP) {
      const need = STEP - carry;
      const q = need / d;
      const p = { x: from.x + (b.x - from.x) * q, y: from.y + (b.y - from.y) * q };
      pts.push(p);
      d -= need;
      from = p;
      carry = 0;
    }
    carry += d;
  }
  if (Math.hypot(pts[pts.length - 1].x - pts[0].x, pts[pts.length - 1].y - pts[0].y) < STEP * 0.5) pts.pop();
  const N = pts.length;
  const tan = pts.map((_, i) => {
    const a = pts[(i - 1 + N) % N], b = pts[(i + 1) % N];
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { x: (b.x - a.x) / l, y: (b.y - a.y) / l };
  });
  const at = pts.map((_, i) => i * STEP);
  const ahead = Math.round(280 / STEP);
  const bend: number[] = [], turn: number[] = [];
  for (let i = 0; i < N; i++) {
    let total = 0, signed = 0;
    for (let k = 0; k < ahead; k++) {
      const a = tan[(i + k) % N], b = tan[(i + k + 1) % N];
      const cr = a.x * b.y - a.y * b.x;
      const ang = Math.asin(Math.max(-1, Math.min(1, cr)));
      total += Math.abs(ang);
      signed += ang;
    }
    bend.push(Math.min(1, total / 1.6));
    turn.push(signed >= 0 ? 1 : -1);
  }
  let w = 0, h = 0;
  for (const p of pts) {
    w = Math.max(w, p.x);
    h = Math.max(h, p.y);
  }
  return { pts, tan, at, len: N * STEP, bend, turn, w: w + 400, h: h + 400 };
}

const wrap = (s: number, len: number) => ((s % len) + len) % len;

/** The point `off` to the side of the middle line, at arc length `s` (positive `off` is to the right of travel). */
export function pointAt(tr: Track, s: number, off = 0): Pt & { tx: number; ty: number } {
  const u = wrap(s, tr.len) / STEP;
  const i = Math.floor(u) % tr.pts.length, j = (i + 1) % tr.pts.length, q = u - Math.floor(u);
  const a = tr.pts[i], b = tr.pts[j];
  const t = tr.tan[i];
  return { x: a.x + (b.x - a.x) * q - t.y * off, y: a.y + (b.y - a.y) * q + t.x * off, tx: t.x, ty: t.y };
}

/** Index of the sample nearest to (x, y), searching around `near`. */
function nearest(tr: Track, x: number, y: number, near: number, span = 40): number {
  const N = tr.pts.length;
  let best = near, bd = Infinity;
  for (let k = -span; k <= span; k++) {
    const i = (near + k + N) % N;
    const p = tr.pts[i];
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  return best;
}

/** Where (x, y) lies along the track: arc length and how far to the side. */
function locate(tr: Track, x: number, y: number, near: number) {
  const i = nearest(tr, x, y, near);
  const p = tr.pts[i], t = tr.tan[i];
  const along = (x - p.x) * t.x + (y - p.y) * t.y;
  const off = -(x - p.x) * t.y + (y - p.y) * t.x;
  return { i, s: wrap(tr.at[i] + along, tr.len), off };
}

export type Racer = {
  kind: Kind;
  x: number;
  y: number;
  /** Heading, in radians. */
  dir: number;
  v: number;
  i: number;
  s: number;
  off: number;
  /** Laps done: -1 before crossing the start line for the first time. */
  lap: number;
  half: boolean;
  /** Total distance along the track: the order of the race. */
  prog: number;
  /** Race time when it crossed the finish, or null. */
  done: number | null;
  item: Item | null;
  /** Seconds left of each effect. */
  boost: number;
  wind: number;
  spin: number;
  sink: number;
  eat: number;
  /** Slipstream built up behind someone, 0..1. */
  slip: number;
  /** For the AI: which side of the track it likes, and when it uses its item. */
  lane: number;
  useIn: number;
  /** For the drawing: stroke animation, and time since the last push. */
  phase: number;
  since: number;
  /** Was in a boost lane last step. */
  inLane: boolean;
  /** Wobble after a bump. */
  bump: number;
  /** The broken ice it has sunk into (index into `thin`), or -1: it climbs out on the far side. */
  hole: number;
};

export type Box = { x: number; y: number; wait: number };
export type Lane = { s0: number; s1: number; off: number; half: number };
/** Thin ice: 0 thin, 1 cracked, 2 broken open (refreezes after a while). */
export type Thin = { x: number; y: number; s: number; off: number; r: number; stage: 0 | 1 | 2; t: number };
/** A snowball: `target` is who it is rolling towards right now (-1 for nobody). */
/** A snowball; `back` when it was thrown backwards, at whoever skates behind the thrower. */
export type Ball = { x: number; y: number; s: number; off: number; i: number; owner: number; life: number; target: number; back: boolean };
export type Fish = { x: number; y: number; life: number; owner: number };

export type Event =
  | { e: 'count'; n: number }
  | { e: 'go' }
  /** The kid pushed off (one stroke of a leg). */
  | { e: 'push' }
  | { e: 'boost'; who: number }
  | { e: 'pick'; who: number; item: Item }
  | { e: 'use'; who: number; item: Item }
  | { e: 'hit'; who: number; by: number }
  | { e: 'eat'; who: number }
  | { e: 'crack'; who: number }
  | { e: 'sink'; who: number }
  | { e: 'bump'; who: number }
  | { e: 'lap'; lap: number }
  | { e: 'finish'; who: number; place: number };

export type Race = {
  race: number;
  track: Track;
  /** Race time: counts up from -3 (the countdown). */
  t: number;
  racers: Racer[];
  boxes: Box[];
  lanes: Lane[];
  thin: Thin[];
  balls: Ball[];
  fish: Fish[];
  /** Who has finished, in order. */
  order: number[];
  /** How often this track was just lost, 0..3: the animals skate a little slower for each. */
  ease: number;
  events: Event[];
  rnd: () => number;
};

/** Input from the screen for one step. */
export type Input = {
  /** Direction to skate in (radians), or null when not steering. */
  steer: number | null;
  /** Use the item this step. */
  use: boolean;
  /** Throw a snowball backwards this step (other items are used as usual). */
  back?: boolean;
};

/** How each race is set up: who is the rival, how fast the animals skate, how strong the catch-up is. */
export const SETUP: { rival: Exclude<Kind, 'kid'>; speed: number; catchUp: number; assist: number; aiItems: number }[] = [
  { rival: 'fox', speed: 0.86, catchUp: 1, assist: 1, aiItems: 0.3 },
  { rival: 'seal', speed: 0.92, catchUp: 0.8, assist: 0.6, aiItems: 0.6 },
  { rival: 'bear', speed: 0.95, catchUp: 0.6, assist: 0.4, aiItems: 0.8 },
  { rival: 'bear', speed: 1, catchUp: 0.45, assist: 0.3, aiItems: 1 },
];

/** The kid's top speed. */
const VMAX = 330;
/** How quickly you slow down gliding on ice, and in the snow next to the track. */
const GLIDE = 0.22;
const SNOW = 1.6;
/** The kid pushes off with the other leg every STROKE seconds. */
const STROKE = 0.7;
/** For each time a track was just lost the animals skate this much slower, up to MAX_EASE times. */
const EASE = 0.04;
export const MAX_EASE = 3;

/** How each animal skates: top speed (with `SETUP.speed`), how well it keeps speed in bends, how fast it turns, how heavy it is. */
const SKATE: Record<Kind, { top: number; bends: number; wide: number; turnRate: number; mass: number }> = {
  kid: { top: 1, bends: 0.1, wide: 0, turnRate: 3.4, mass: 1 },
  fox: { top: 0.94, bends: 0.08, wide: 0, turnRate: 4, mass: 0.8 },
  seal: { top: 1.1, bends: 0.42, wide: 70, turnRate: 2.4, mass: 1.2 },
  bear: { top: 1, bends: 0.2, wide: 20, turnRate: 2.8, mass: 3 },
};

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Number of thin-ice patches: a healthier island has less thin ice, harder races a little more. */
export function thinCount(health: number, race: number): number {
  const h = Math.max(0, Math.min(100, health));
  return 1 + Math.round(((100 - h) / 100) * 7) + race;
}

export function newRace(race: number, health: number, seed = 7 + race * 101, losses = 0): Race {
  const r = Math.max(0, Math.min(RACES - 1, Math.floor(race)));
  const tr = makeTrack(r);
  const rnd = mulberry(seed);
  const L = tr.len;
  const kinds: Kind[] = ['kid', 'fox', 'seal', 'bear'];
  // A grid behind the start line: the kid at the back on the first race? No: in the middle, so it starts in the pack.
  const grid: [number, number][] = [[-90, 55], [-90, -55], [-200, 55], [-200, -55]];
  const slot = [2, 0, 1, 3];
  const racers: Racer[] = kinds.map((kind, k) => {
    const [ds, off] = grid[slot[k]];
    const s = wrap(ds, L);
    const p = pointAt(tr, s, off);
    return {
      kind, x: p.x, y: p.y, dir: Math.atan2(p.ty, p.tx), v: 0,
      i: Math.round(s / STEP) % tr.pts.length, s, off, lap: -1, half: true, prog: ds,
      done: null, item: null, boost: 0, wind: 0, spin: 0, sink: 0, eat: 0, slip: 0,
      lane: off, useIn: 0, phase: rnd() * 6, since: 9, inLane: false, bump: 0, hole: -1,
    };
  });

  // Boost lanes on the straightest stretches, things to pick up spread round the lap.
  const lanes: Lane[] = [];
  const straight: number[] = [];
  for (let i = 0; i < tr.pts.length; i += 4) if (tr.bend[i] < 0.12) straight.push(i);
  const used: number[] = [];
  for (const i of straight) {
    const s = tr.at[i];
    if (s < 400 || s > L - 300) continue;
    if (used.some((u) => Math.abs(u - s) < L / 4)) continue;
    used.push(s);
    lanes.push({ s0: s, s1: s + 200, off: (lanes.length % 2 ? -1 : 1) * 70, half: 38 });
    if (lanes.length >= 2 + Math.min(1, r)) break;
  }
  const boxes: Box[] = [];
  for (const f of [0.2, 0.5, 0.78]) {
    for (const off of [-85, 0, 85]) {
      const p = pointAt(tr, L * f, off);
      boxes.push({ x: p.x, y: p.y, wait: 0 });
    }
  }
  // Thin ice: away from the start, boost lanes and boxes, spread round the lap.
  const thin: Thin[] = [];
  const want = thinCount(health, r);
  for (let k = 0; k < want; k++) {
    for (let tries = 0; tries < 30; tries++) {
      const s = L * (0.1 + 0.85 * ((k + rnd() * 0.8) / want));
      const off = (rnd() * 2 - 1) * (HALF - 50);
      const p = pointAt(tr, s, off);
      const rr = 46 + rnd() * 18;
      const near = (q: Pt, d: number) => Math.hypot(q.x - p.x, q.y - p.y) < d;
      if (boxes.some((b) => near(b, 120)) || thin.some((t) => near(t, 160))) continue;
      if (lanes.some((l) => s > l.s0 - 80 && s < l.s1 + 80 && Math.abs(off - l.off) < 90)) continue;
      thin.push({ x: p.x, y: p.y, s, off, r: rr, stage: 0, t: 0 });
      break;
    }
  }
  const ease = Math.max(0, Math.min(MAX_EASE, Math.floor(losses)));
  return { race: r, track: tr, t: -3, racers, boxes, lanes, thin, balls: [], fish: [], order: [], ease, events: [], rnd };
}

/** The order of the race right now: indexes into `racers`, first place first. */
export function ranking(st: Race): number[] {
  const rest = st.racers.map((_, k) => k).filter((k) => !st.order.includes(k));
  rest.sort((a, b) => st.racers[b].prog - st.racers[a].prog);
  return [...st.order, ...rest];
}

/** Which lap a racer is on, 1..LAPS, for showing. */
export const lapOf = (r: Racer) => Math.max(1, Math.min(LAPS, r.lap + 1));

const angDiff = (a: number, b: number) => {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
};

function rollItem(st: Race, place: number): Item {
  // In front you get things to defend with, at the back things to catch up with.
  const table: Record<Item, number>[] = [
    { ball: 3, fish: 4, flake: 2, wind: 1 },
    { ball: 3, fish: 2, flake: 3, wind: 2 },
    { ball: 3, fish: 1, flake: 3, wind: 3 },
    { ball: 2, fish: 0, flake: 4, wind: 5 },
  ];
  const w = table[Math.min(3, place)];
  const sum = Object.values(w).reduce((a, b) => a + b, 0);
  let x = st.rnd() * sum;
  for (const [k, n] of Object.entries(w) as [Item, number][]) {
    x -= n;
    if (x < 0) return k;
  }
  return 'flake';
}

function useItem(st: Race, who: number, back = false) {
  const r = st.racers[who];
  const it = r.item;
  if (!it) return;
  r.item = null;
  st.events.push({ e: 'use', who, item: it });
  if (it === 'flake') r.boost = Math.max(r.boost, 1.3);
  else if (it === 'wind') r.wind = 3.5;
  else if (it === 'ball') {
    const s = r.s + (back ? -50 : 50);
    const p = pointAt(st.track, s, r.off);
    st.balls.push({ x: p.x, y: p.y, s, off: r.off, i: r.i, owner: who, life: 4, target: -1, back });
  } else if (it === 'fish') {
    st.fish.push({ x: r.x - Math.cos(r.dir) * 70, y: r.y - Math.sin(r.dir) * 70, life: 18, owner: who });
  }
}

/** Advances the race by `dt` seconds (call with small steps, e.g. 1/60). */
export function step(st: Race, input: Input, dt: number) {
  const tr = st.track;
  const L = tr.len;
  const before = st.t;
  st.t += dt;
  if (st.t < 0) {
    if (Math.ceil(st.t) !== Math.ceil(before)) st.events.push({ e: 'count', n: -Math.ceil(before) });
    return;
  }
  if (before < 0) st.events.push({ e: 'go' });
  const setup = SETUP[st.race];
  const kid = st.racers[0];
  const order = ranking(st);
  const placeOf = (k: number) => order.indexOf(k);

  st.racers.forEach((r, k) => {
    const sk = SKATE[r.kind];
    const isKid = k === 0;
    const finished = r.done !== null;
    r.since += dt;
    for (const key of ['boost', 'wind', 'spin', 'sink', 'eat', 'bump'] as const) r[key] = Math.max(0, r[key] - dt);
    if (r.sink <= 0 && r.hole >= 0) {
      // Out of the water, onto solid ice just past the hole, facing along the track.
      const h = st.thin[r.hole];
      const side = Math.max(-HALF + 30, Math.min(HALF - 30, r.off));
      // The first spot ahead clear of every hole (in a tight bend, a step along the track can still be in it).
      let p = pointAt(tr, h.s + h.r + 40, side);
      for (let ds = h.r + 40; ds < 600; ds += 30) {
        p = pointAt(tr, h.s + ds, side);
        if (st.thin.every((t) => Math.hypot(t.x - p.x, t.y - p.y) > t.r + 30)) break;
      }
      r.x = p.x;
      r.y = p.y;
      r.dir = Math.atan2(p.ty, p.tx);
      r.v = 90;
      r.hole = -1;
    }
    const stuck = r.spin > 0 || r.sink > 0 || r.eat > 0;
    // 0 on the ice (and just past the flags), growing to 1 in deep snow.
    const snow = Math.max(0, Math.min(1, (Math.abs(r.off) - ROUGH_FROM) / (ROUGH_FULL - ROUGH_FROM)));

    // ---- steering ----
    let want: number | null = null;
    if (r.spin > 0) {
      r.dir += dt * 11;
    } else if (r.eat <= 0) {
      if (isKid && !finished && input.steer !== null) want = input.steer;
      else {
        // Follow the track a little ahead, on the lane it likes (the kid: where it is now, kept on the ice).
        const look = 150 + r.v * 0.35;
        let lane = r.lane;
        if (isKid) lane = Math.max(-HALF + 40, Math.min(HALF - 40, r.off));
        else {
          lane -= tr.turn[r.i] * tr.bend[r.i] * sk.wide;
          // Dodge broken ice ahead.
          for (const t of st.thin) {
            if (t.stage === 0) continue;
            const ds = wrap(t.s - r.s, L);
            if (ds > 30 && ds < 260 && Math.abs(lane - t.off) < t.r + 40) lane = t.off + (lane > t.off ? 1 : -1) * (t.r + 60);
          }
          lane = Math.max(-HALF + 30, Math.min(HALF - 30, lane));
        }
        const p = pointAt(tr, r.s + look, lane);
        want = Math.atan2(p.y - r.y, p.x - r.x);
      }
      if (want !== null) {
        const rate = sk.turnRate * (isKid && input.steer === null && !finished ? setup.assist : 1);
        const d = angDiff(r.dir, want);
        r.dir += Math.max(-rate * dt, Math.min(rate * dt, d));
      }
    }

    // ---- speed ----
    let top = VMAX * sk.top;
    if (!isKid || finished) top *= setup.speed * (1 - EASE * st.ease) * (r.kind === setup.rival ? 1.05 : 1);
    // Catch-up: far ahead of the kid, slow down a little; far behind, speed up.
    const gap = r.prog - kid.prog;
    const smooth = (x: number) => Math.max(0, Math.min(1, x));
    if (!isKid && kid.done === null) top *= gap > 0 ? 1 - setup.catchUp * 0.3 * smooth(gap / 900) : 1 + (0.08 + setup.catchUp * 0.14) * smooth(-gap / 700);
    if (isKid) {
      const lead = st.racers[order[0]];
      if (order[0] !== 0) top *= 1 + setup.catchUp * 0.1 * smooth((lead.prog - r.prog) / 700);
    }
    top *= 1 - sk.bends * tr.bend[r.i] * (isKid ? 0 : 1);
    let mult = 1;
    if (r.boost > 0) mult += 0.45;
    if (r.wind > 0) mult += 0.25;
    mult += 0.15 * r.slip;
    mult *= 1 - 0.4 * snow;
    const cap = top * mult;

    if (stuck) r.v *= Math.pow(0.15, dt);
    else if (isKid && !finished) {
      // The kid speeds up just like the animals do (so nobody is quicker off the start), and pushes
      // off with one leg and then the other in a steady rhythm: that is the stroke you see.
      if (r.sink <= 0 && r.v < cap) r.v += (cap - r.v) * 1.1 * dt + 30 * dt;
      if (r.since >= STROKE && r.sink <= 0) {
        r.since = 0;
        st.events.push({ e: 'push' });
      }
      if (r.boost > 0 || r.wind > 0) r.v = Math.max(r.v, cap * 0.92);
    } else {
      // Animals push off steadily towards their own speed.
      if (r.v < cap) r.v += (cap - r.v) * 1.1 * dt + 30 * dt;
      if (r.since > 0.75) r.since = 0;
    }
    r.v -= r.v * (GLIDE + (SNOW - GLIDE) * snow) * dt;
    if (r.v > cap) r.v -= (r.v - cap) * 2.5 * dt;
    r.v = Math.max(0, r.v);
    r.phase += dt * (2 + r.v / 50);

    // ---- move ----
    r.x += Math.cos(r.dir) * r.v * dt;
    r.y += Math.sin(r.dir) * r.v * dt;
    const loc = locate(tr, r.x, r.y, r.i);
    if (Math.abs(loc.off) > BANK) {
      const p = pointAt(tr, loc.s, Math.sign(loc.off) * BANK);
      r.x = p.x;
      r.y = p.y;
      // Slide along the bank instead of stopping dead: turn towards the track.
      r.v *= Math.pow(0.5, dt);
      r.dir += Math.max(-2 * dt, Math.min(2 * dt, angDiff(r.dir, Math.atan2(p.ty, p.tx))));
      loc.off = Math.sign(loc.off) * BANK;
    }
    const prevS = r.s;
    r.i = loc.i;
    r.s = loc.s;
    r.off = loc.off;
    if (r.s > L * 0.4 && r.s < L * 0.6) r.half = true;
    if (prevS - r.s > L / 2) {
      if (r.half) {
        r.lap++;
        r.half = false;
        if (isKid && r.lap > 0 && r.lap < LAPS) st.events.push({ e: 'lap', lap: r.lap + 1 });
      }
    } else if (r.s - prevS > L / 2) {
      r.lap--;
      r.half = true;
    }
    r.prog = r.lap * L + r.s;
    if (r.done === null && r.lap >= LAPS) {
      r.done = st.t;
      st.order.push(k);
      st.events.push({ e: 'finish', who: k, place: st.order.length });
    }

    // ---- boost lanes ----
    const inLane = st.lanes.some((l) => {
      const ds = wrap(r.s - l.s0, L);
      return ds < l.s1 - l.s0 && Math.abs(r.off - l.off) < l.half;
    });
    if (inLane) {
      r.boost = Math.max(r.boost, 0.7);
      if (!r.inLane) st.events.push({ e: 'boost', who: k });
    }
    r.inLane = inLane;

    // ---- things to pick up ----
    for (const b of st.boxes) {
      if (b.wait > 0 || Math.hypot(b.x - r.x, b.y - r.y) > 55) continue;
      b.wait = 3;
      if (!r.item && !finished) {
        r.item = rollItem(st, placeOf(k));
        r.useIn = 1 + st.rnd() * 3;
        st.events.push({ e: 'pick', who: k, item: r.item });
      }
    }

    // ---- thin ice ----
    st.thin.forEach((t, ti) => {
      if (r.hole >= 0 || Math.hypot(t.x - r.x, t.y - r.y) > t.r) return;
      if (t.stage === 0) {
        t.stage = 1;
        t.t = 0;
        r.v *= 0.85;
        st.events.push({ e: 'crack', who: k });
      } else if ((t.stage === 1 && t.t > 0.7) || t.stage === 2) {
        if (r.sink <= 0) {
          t.stage = 2;
          t.t = 0;
          r.sink = 1;
          r.hole = ti;
          r.x = t.x;
          r.y = t.y;
          r.v = 0;
          st.events.push({ e: 'sink', who: k });
        }
      }
    });

    // ---- slipstream ----
    let behind = false;
    if (!stuck) {
      for (const o of st.racers) {
        if (o === r) continue;
        const dx = o.x - r.x, dy = o.y - r.y;
        const along = dx * Math.cos(r.dir) + dy * Math.sin(r.dir);
        const side = -dx * Math.sin(r.dir) + dy * Math.cos(r.dir);
        if (along > 40 && along < 240 && Math.abs(side) < 60 && o.v > 80) behind = true;
      }
    }
    r.slip = Math.max(0, Math.min(1, r.slip + (behind ? 1.4 : -2) * dt));

    // ---- the AI uses its item ----
    if (!isKid && r.item && !finished) {
      r.useIn -= dt;
      if (r.useIn <= 0) {
        const aheadClose = st.racers.some((o) => o !== r && o.prog - r.prog > 60 && o.prog - r.prog < 900);
        const behindClose = st.racers.some((o) => o !== r && r.prog - o.prog > 40 && r.prog - o.prog < 400);
        const it = r.item;
        const ready = it === 'flake' || it === 'wind' || (it === 'ball' && aheadClose) || (it === 'fish' && behindClose) || r.useIn < -5;
        if (ready && st.rnd() < setup.aiItems + (r.useIn < -5 ? 1 : 0)) useItem(st, k);
        else r.useIn = 0.5;
      }
    }
  });

  if ((input.use || input.back) && kid.done === null && kid.spin <= 0 && kid.sink <= 0) useItem(st, 0, !!input.back);

  // ---- bumping into each other: the bear shoves ----
  for (let a = 0; a < st.racers.length; a++) {
    for (let b = a + 1; b < st.racers.length; b++) {
      const A = st.racers[a], B = st.racers[b];
      const dx = B.x - A.x, dy = B.y - A.y;
      const d = Math.hypot(dx, dy);
      if (d >= 48 || d === 0) continue;
      const ma = SKATE[A.kind].mass, mb = SKATE[B.kind].mass;
      const push = 48 - d;
      A.x -= (dx / d) * push * (mb / (ma + mb));
      A.y -= (dy / d) * push * (mb / (ma + mb));
      B.x += (dx / d) * push * (ma / (ma + mb));
      B.y += (dy / d) * push * (ma / (ma + mb));
      for (const [me, other, k] of [[A, B, a], [B, A, b]] as const) {
        if (SKATE[other.kind].mass > SKATE[me.kind].mass * 2 && me.bump <= 0) {
          me.bump = 0.6;
          me.v *= 0.75;
          st.events.push({ e: 'bump', who: k });
        }
      }
    }
  }

  // ---- snowballs roll along the track and steer towards whoever is ahead (or behind, thrown backwards) ----
  for (const ball of st.balls) {
    const way = ball.back ? -1 : 1;
    ball.life -= dt;
    ball.s += way * 560 * dt;
    let target: Racer | null = null, best = 1200;
    ball.target = -1;
    st.racers.forEach((o, k) => {
      if (k === ball.owner || o.done !== null) return;
      const ds = wrap(way * (o.s - ball.s), L);
      if (ds < best) {
        best = ds;
        target = o;
        ball.target = k;
      }
    });
    if (target) ball.off += Math.max(-200 * dt, Math.min(200 * dt, (target as Racer).off - ball.off));
    const p = pointAt(tr, ball.s, ball.off);
    ball.x = p.x;
    ball.y = p.y;
    st.racers.forEach((o, k) => {
      if (k === ball.owner || ball.life <= 0 || o.spin > 0) return;
      if (Math.hypot(o.x - ball.x, o.y - ball.y) < 46) {
        o.spin = k === 0 && st.race === 0 ? 0.8 : 1.2;
        o.v *= 0.35;
        ball.life = 0;
        st.events.push({ e: 'hit', who: k, by: ball.owner });
      }
    });
  }
  st.balls = st.balls.filter((b) => b.life > 0);

  // ---- fish: a seal or bear that passes stops to eat it ----
  for (const f of st.fish) {
    f.life -= dt;
    st.racers.forEach((o, k) => {
      if (f.life <= 0 || (o.kind !== 'seal' && o.kind !== 'bear') || o.eat > 0) return;
      if (Math.hypot(o.x - f.x, o.y - f.y) < 60) {
        o.eat = 1.4;
        o.v *= 0.2;
        f.life = 0;
        st.events.push({ e: 'eat', who: k });
      }
    });
  }
  st.fish = st.fish.filter((f) => f.life > 0);

  for (const b of st.boxes) b.wait = Math.max(0, b.wait - dt);
  for (const t of st.thin) {
    t.t += dt;
    // Broken ice freezes over again after a while (thin again, not cracked).
    if (t.stage === 2 && t.t > 7) {
      t.stage = 0;
      t.t = 0;
    }
  }
}

/** The kid's place when it finished (1..4), or its place right now. */
export function placeOfKid(st: Race): number {
  return ranking(st).indexOf(0) + 1;
}
