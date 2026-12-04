// How the island's animals move: where each one is at a moment, and where a roaming one goes next. Plain rules
// with the clock passed in, no engine and no drawing (Engine.animalAt and Engine.roam ask; animals.test.ts tests).

import type { Animal } from '../geo';
import { animalH } from '../sizes';

const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(bx - ax, by - ay);

const HOVERS = new Set(['g-butterfly', 'bee', 'libel']);
/** Insects: they flutter about in the air, wherever they like. */
export const hovers = (a: { art: string; fly?: boolean }) => !!a.fly && HOVERS.has(a.art);
/** Birds: they hop about and fly off now and then. */
export const isBird = (a: { art: string; fly?: boolean }) => !!a.fly && !HOVERS.has(a.art);

/** Where an animal is drawn: its feet at (x, y), `lift` off the ground, facing left when `flip`. */
export type Pos = { x: number; y: number; lift: number; flip: boolean; rot?: number; wings?: { beat: number; glide: boolean } };

/**
 * An animal roaming its island: it goes from (x, y) to (tx, ty), leaving at `t0` and taking `dur` seconds,
 * then stays put until `until`. `flight`: a bird flying this leg instead of hopping. `then`: where it goes
 * next for sure (the other side of a zebra crossing).
 */
export type Roam = { x: number; y: number; tx: number; ty: number; t0: number; dur: number; until: number; flip: boolean; flight?: boolean; then?: [number, number] };

/** Where a roaming animal goes next. */
export type Roamed = { x: number; y: number; flight?: boolean; then?: [number, number] };

/**
 * An animal on its way to fallen fruit: it leaves `from` at `t0`, takes `go` seconds to reach the fruit at
 * (tx, ty), eats it (`ate`), and walks back home (`back`).
 */
export type Errand = {
  fruit: string; art: string; tx: number; ty: number; from: { x: number; y: number }; t0: number; go: number;
  ate?: number; back?: { from: { x: number; y: number }; t0: number };
};

/**
 * A leaper's round: it glides along under the surface, then leaps out of the water LEAPS times in a row and
 * goes back the other way. Seconds and pixels.
 */
export const LEAP = { under: 3.6, hop: 1.2, gap: 0.5, leaps: 3, underRun: 170, hopRun: 165, gapRun: 30, height: 50 };
export const LEAP_ROUND = LEAP.under + LEAP.leaps * LEAP.hop + (LEAP.leaps - 1) * LEAP.gap;
export const LEAP_RUN = LEAP.underRun + LEAP.leaps * LEAP.hopRun + (LEAP.leaps - 1) * LEAP.gapRun;
/** Where a leaper is: `hop` is how far it is through a leap (null: under water), `out`/`in` how far its splashes are. */
export type LeapPos = { x: number; y: number; dir: number; hop: number | null; under: number; out: number | null; in: { q: number; x: number } | null };

/** Where a leaper is at `time`: back and forth past its home, under water and in leaps. */
export function leapAt(a: Animal, index: number, time: number): LeapPos {
  const t = time + index * 3.7;
  const round = Math.floor(t / LEAP_ROUND);
  const u = t - round * LEAP_ROUND;
  const dir = round % 2 === 0 ? 1 : -1;
  const start = a.x - (dir * LEAP_RUN) / 2;
  // Its line wanders a little up and down the water over the rounds.
  const y = a.y + Math.sin(round * 1.7 + index) * 22;
  const at = (run: number) => start + dir * run;
  if (u < LEAP.under) {
    const q = u / LEAP.under;
    // Speeding up towards the first leap; the splash of the last one still fading.
    const lastIn = u < 0.9 ? { q: u / 0.9, x: at(0) } : null;
    return { x: at(LEAP.underRun * q * q), y, dir, hop: null, under: q, out: null, in: lastIn };
  }
  let v = u - LEAP.under;
  let run = LEAP.underRun;
  for (let j = 0; j < LEAP.leaps; j++) {
    if (v < LEAP.hop) {
      const q = v / LEAP.hop;
      return { x: at(run + LEAP.hopRun * q), y, dir, hop: q, under: 0, out: v < 0.8 ? v / 0.8 : null, in: null };
    }
    v -= LEAP.hop;
    run += LEAP.hopRun;
    if (j < LEAP.leaps - 1 && v < LEAP.gap) {
      const q = v / LEAP.gap;
      return { x: at(run + LEAP.gapRun * q), y, dir, hop: null, under: 1, out: null, in: { q: Math.min(1, v / 0.9), x: at(run) } };
    }
    v -= LEAP.gap;
    run += LEAP.gapRun;
  }
  return { x: at(LEAP_RUN), y, dir, hop: null, under: 1, out: null, in: null };
}

/** A leaper as a plain position (its arc's height as lift). */
export function leaperPos(a: Animal, index: number, time: number): Pos {
  const l = leapAt(a, index, time);
  const q = l.hop ?? 0;
  return { x: l.x, y: l.y, lift: l.hop === null ? 0 : LEAP.height * 4 * q * (1 - q), flip: l.dir < 0 };
}

/** Where a swimmer is while it paddles about near its home. */
export function swimAt(a: Animal, index: number, time: number): Pos {
  const k = time * 0.35 + index * 2.1;
  return {
    x: a.x + Math.cos(k) * 26,
    y: a.y + Math.sin(k * 1.3) * 26 * 0.4,
    lift: Math.abs(Math.sin(time * 2.4 + index)) * 3,
    flip: Math.sin(k) > 0,
  };
}

/**
 * Where a roaming animal is at `t` on its leg `r` (none yet: at `home`), and how it moves: walkers hop,
 * birds hop and flutter, insects hover.
 */
export function roamPos(a: Animal, index: number, r: Roam | undefined, home: [number, number], t: number): Pos {
  if (!r) return { x: home[0], y: home[1], lift: hovers(a) ? 40 : 0, flip: false };
  const q = r.dur > 0 ? Math.min(1, Math.max(0, (t - r.t0) / r.dur)) : 1;
  const going = q > 0 && q < 1;
  const d = dist(r.x, r.y, r.tx, r.ty);
  // A flight starts and ends slowly; walking and hopping keep one pace.
  const k = r.flight ? q * q * (3 - 2 * q) : q;
  let x = r.x + (r.tx - r.x) * k;
  let y = r.y + (r.ty - r.y) * k;
  if (r.flight && d > 0) {
    // A flight swoops a little to one side instead of going in a ruler-straight line.
    const bend = Math.sin(Math.PI * k) * d * 0.18 * (r.t0 % 2 < 1 ? 1 : -1);
    x += (-(r.ty - r.y) / d) * bend;
    y += ((r.tx - r.x) / d) * bend * 0.6;
  }
  const sign = r.flip ? -1 : 1;
  if (hovers(a)) {
    // Fluttering about: never quite still, never quite straight.
    const wob = a.art === 'g-butterfly' ? 12 : 6;
    x += Math.sin(t * 2.3 + index) * wob;
    y += Math.sin(t * 3.1 + index * 1.7) * wob * 0.5;
    return { x, y, lift: 40 + Math.sin(t * 3 + index) * 8, flip: r.flip };
  }
  if (isBird(a)) {
    if (going && r.flight) {
      // Off the ground with a jump, wings out; up in an arc, the body tilting up when it takes off and
      // down when it lands, and gliding in with the wings held up for the last bit.
      const lift = Math.sin(Math.PI * q) * Math.min(110, 20 + d * 0.3);
      const wings = q > 0.03 && q < 0.97 ? { beat: t - r.t0, glide: q > 0.82 } : undefined;
      return { x, y, lift, flip: r.flip, rot: -(1 - 2 * q) * 0.12 * sign, wings };
    }
    if (going) {
      const hops = Math.max(1, Math.round(d / 22));
      return { x, y, lift: Math.abs(Math.sin(Math.PI * hops * q)) * 7, flip: r.flip };
    }
    // Sitting: now and then it pecks at the ground.
    const ph = (t * 0.8 + index * 0.37) % 1;
    const peck = ph > 0.55 && ph < 0.8 ? Math.sin(((ph - 0.55) / 0.25) * Math.PI * 2) ** 2 : 0;
    return { x, y, lift: 0, flip: r.flip, rot: peck * 0.45 * sign };
  }
  const hop = going ? Math.abs(Math.sin((t - r.t0) * 10 + index)) * Math.max(2, animalH(a) * 0.07) : 0;
  return { x, y, lift: hop, flip: r.flip };
}

/**
 * Where an animal on an errand is at `t`: on the way to the fruit or back home in a straight line (a bird flies
 * over in an arc, others hop along), or at the fruit, nibbling. `home` is where it would be without the errand.
 */
export function errandPos(a: Animal, e: Errand, home: Pos, t: number): Pos {
  const trip = (from: { x: number; y: number }, to: { x: number; y: number }, q: number): Pos => ({
    x: from.x + (to.x - from.x) * q,
    y: from.y + (to.y - from.y) * q,
    lift: hovers(a) ? home.lift
      : isBird(a) ? Math.sin(Math.PI * q) * Math.min(70, dist(from.x, from.y, to.x, to.y) * 0.3)
        : Math.abs(Math.sin(t * 14)) * 7,
    flip: to.x < from.x,
    wings: isBird(a) && q > 0.04 && q < 0.96 ? { beat: t, glide: q > 0.8 } : undefined,
  });
  const at = { x: e.tx, y: e.ty };
  if (e.back) {
    const q = (t - e.back.t0) / e.go;
    return q >= 1 ? home : trip(e.back.from, home, q);
  }
  const q = (t - e.t0) / e.go;
  if (q < 1) return trip(e.from, at, q);
  // At the fruit: nibbling (a bird pecks at it).
  const flip = e.tx < e.from.x;
  if (isBird(a)) return { ...at, lift: 0, flip, rot: Math.max(0, Math.sin(t * 9)) * 0.45 * (flip ? -1 : 1) };
  return { ...at, lift: a.fly ? 8 : Math.abs(Math.sin(t * 9)) * 2, flip };
}

/** What the roaming rules need to know of the island. */
export type RoamWorld = {
  /** On the island at all (an insect may flutter over anything there). */
  onIsland(x: number, y: number): boolean;
  /** Can an animal stand here: land, not in a pond, not inside something. */
  ground(x: number, y: number): boolean;
  /** May an animal on foot be here (not on a street, see Engine.animalMay)? */
  may(x: number, y: number): boolean;
  /** Would an animal here be hidden behind something tall? */
  covered(x: number, y: number): boolean;
  /** Can an animal on foot go straight from one place to the other? */
  way(x: number, y: number, tx: number, ty: number): boolean;
  /** Both ends of every zebra crossing. */
  crossings: [number, number][][];
};

/** Where a roaming animal goes next from where its leg `r` ends. `random` is Math.random (a test gives its own). */
export function nextRoam(a: Animal, r: Roam, world: RoamWorld, random: () => number = Math.random): Roamed {
  const { tx: x, ty: y } = r;
  if (r.then) return { x: r.then[0], y: r.then[1] };
  if (hovers(a)) {
    for (let k = 0; k < 12; k++) {
      const ang = random() * Math.PI * 2;
      const len = 60 + random() * 200;
      const nx = x + Math.cos(ang) * len;
      const ny = y + Math.sin(ang) * len * 0.7;
      if (world.onIsland(nx, ny) && !world.covered(nx, ny)) return { x: nx, y: ny };
    }
    return { x: a.x, y: a.y };
  }
  const bird = isBird(a);
  const flight = bird && random() < 0.45;
  // Now and then an animal on foot heads for a zebra crossing nearby, and over it.
  if (!bird && random() < 0.3) {
    const near = world.crossings
      .flatMap(([p, q]) => [[p, q], [q, p]] as [number, number][][])
      .filter(([p]) => dist(x, y, p[0], p[1]) < 450 && world.way(x, y, p[0], p[1]));
    if (near.length) {
      const [p, q] = near[Math.floor(random() * near.length)];
      return { x: p[0], y: p[1], then: q };
    }
  }
  for (let k = 0; k < 16; k++) {
    const ang = random() * Math.PI * 2;
    const len = flight ? 200 + random() * 380 : bird ? 25 + random() * 50 : 50 + random() * 180;
    const nx = x + Math.cos(ang) * len;
    const ny = y + Math.sin(ang) * len * 0.75;
    if (!world.ground(nx, ny) || !world.may(nx, ny) || world.covered(nx, ny)) continue;
    if (flight || world.way(x, y, nx, ny)) return { x: nx, y: ny, flight };
  }
  return { x, y };
}

/** The next leg of a roaming animal, leaving at `t` from where leg `r` ended for `next`, and the rest after it. */
export function nextLeg(a: Animal, r: Roam, next: Roamed, t: number, random: () => number = Math.random): Roam {
  const bird = isBird(a);
  const flight = bird && !!next.flight;
  const d = dist(r.tx, r.ty, next.x, next.y);
  const speed = hovers(a) ? 55 : bird ? (flight ? 210 : 60) : 26 + animalH(a) * 0.4;
  const dur = d / speed;
  const rest = hovers(a) ? 0.6 + random() * 2 : bird ? 0.8 + random() * 2.5 : 1.5 + random() * 4;
  return {
    x: r.tx, y: r.ty, tx: next.x, ty: next.y, t0: t, dur, until: t + dur + (next.then ? 0.3 : rest),
    flip: Math.abs(next.x - r.tx) > 2 ? next.x < r.tx : bird ? random() < 0.5 : r.flip, flight, then: next.then,
  };
}
