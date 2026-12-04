// The pole-jump game on Waterland (fierljeppen): plain logic, no React and no drawing (see JumpGame.tsx).
//
// Five courses, each harder than the one before: one narrow ditch, a wider one, two in a row, and twice three
// in a row. At every ditch you do the same four things:
//
//   run      every tap of the run button is a step: the faster you tap, the faster you run, and the faster you
//            run, the higher you jump onto the pole. Press the pole button when you are on the take-off board: the
//            nearer to the edge, the higher. Too early and the pole sticks in the grass: you run into the ditch.
//            No press at all and you run into the ditch too.
//   climb    the pole swings over the ditch with you on it. Every press of the climb button is one grip higher
//            (holding it climbs slowly). The higher you are, the further the pole carries you.
//   let go   once the pole is past upright you let go: too early and you drop into the ditch, later and you fly
//            further, too late and the pole thumps down with you on it.
//
// Everything is in metres and seconds. x runs from the near edge of the ditch (0) to the far bank (the ditch's
// width and on), y is up from the top of the banks. The island's health goes in as `coping` (0 sick, 1 well):
// on a sick island the ditches are wider and fuller, the take-off board is shorter (mud) and the far edge is a
// strip of mud that you slide back off. The poles are as long as on a healthy island, so getting the island
// ready makes every ditch easier and the furthest jump longer.

export const COURSES = 5;
/** How wide the ditches of each course are on a healthy island. */
const WIDTHS: number[][] = [[2.4], [3.0], [3.0, 3.6], [3.6, 4.2, 4.8], [4.4, 5.0, 5.6]];
/** How many ditches each course has, and all of them together. */
export const ROW = WIDTHS.map((row) => row.length);
export const DITCHES = ROW.reduce((a, b) => a + b, 0);
/** The place of a ditch among all the ditches (for the best jumps in the save). */
export const ditchNo = (course: number, k: number) => ROW.slice(0, course).reduce((a, b) => a + b, 0) + k;

/** How tall the jumper is, how long the run-up, how deep the ditch bed lies under the banks. */
export const KID = 1.3;
export const RUN = 5.5;
export const BED = 1.05;
/** From the near edge of one ditch to the near edge of the next in a row: room to land, then a new run-up. */
export const LAND_ROOM = 3.4;
/** Hanging on the pole: from the hands to the feet. */
export const BODY = 0.95;
/** Where the hands hold the pole when it is planted: above the bank, and before the foot of the pole. A good take-off is a jump up it, at most this far. */
const HANDS = 1.3;
const REACH = 0.45;
const JUMP = 0.6;
const SPEED = 4.2;
/** How much one tap of the run button adds to your pace, how fast it ebbs away (per second), and how slow you can get. */
const PACE_TAP = 0.2;
const PACE_EBB = 0.35;
const PACE_MIN = 0.15;
const GRAV = 9;
/** The swing: how fast the pole goes over the top, and how much it speeds up as it falls (an upside-down pendulum). */
const TOP = 0.5;
const PULL = 1.7;
/** From this angle past upright you may let go. */
export const OVER = 0.1;
/** Letting go, you push off from the pole: forwards and a little up. */
const PUSH = 0.6;
const HOP = 0.9;

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

/** What makes a ditch easier or harder: the island's health (0-1), the player's age (0 for six .. 4 for ten), and how often this ditch just went wrong. */
export type Tune = { coping: number; grade: number; misses: number };

/** One ditch, as the game plays it. */
export type Ditch = {
  /** Its width now, and on a healthy island. */
  w: number;
  w0: number;
  /** The strip of mud along the far edge that you slide back off (0 on a healthy island). */
  mud: number;
  /** How long the take-off board is. */
  plank: number;
  /** Where the foot of the pole goes in, and how long the pole is. */
  foot: number;
  pole: number;
  /** How many grips there are to climb, and how much higher one grip is. */
  grips: number;
  grip: number;
  /** How far the water stands under the banks. */
  drop: number;
  /** Everything takes this much longer (for the youngest, and after two misses). */
  slow: number;
  /** The climbing goes by itself. */
  auto: boolean;
  /** Show the way: the right moments light up. */
  help: boolean;
  /** How firm the banks are, 0 mud .. 1 firm. */
  firm: number;
};

/** How much longer the youngest get (as `patience` in state/age.ts). */
const PATIENCE = [1.5, 1.25, 1, 1, 1];

export function ditchOf(course: number, k: number, tune: Tune): Ditch {
  const c = clamp(course, 0, COURSES - 1);
  const w0 = WIDTHS[c][clamp(k, 0, ROW[c] - 1)];
  const firm = clamp(tune.coping);
  const hard = ditchNo(c, k) / (DITCHES - 1);
  const w = Math.round(w0 * (1 + 0.2 * (1 - firm)) * 20) / 20;
  const foot0 = clamp(0.36 * w0, 0.9, 1.5);
  const help = tune.misses >= 2;
  const young = tune.grade <= 1;
  const foot = clamp(0.36 * w, 0.9, 1.5);
  // The highest you get by jumping onto it: from there on you climb.
  const low = Math.hypot(foot + REACH, HANDS + BED) + JUMP;
  const pole = Math.round(Math.max(w0 - foot0 + BODY + 1.25 + 0.3 * hard, low + 1.25) * 10) / 10;
  const grips = clamp(Math.round((pole - 0.15 - low) / 0.3), 4, 8);
  return {
    w,
    w0,
    mud: Math.round(0.4 * (1 - firm) * 20) / 20,
    plank: (1.9 - 0.6 * hard) * (0.72 + 0.28 * firm) * (help ? 1.25 : 1),
    foot,
    pole,
    grips,
    grip: (pole - 0.15 - low) / grips,
    drop: 0.26 + 0.36 * firm,
    slow: (PATIENCE[clamp(Math.round(tune.grade), 0, 4)] ?? 1) * (help ? 1.3 : tune.misses === 1 ? 1.1 : 1),
    // On the first ditch the youngest only run, plant and let go; after two misses anywhere the climb helps them too.
    auto: young && (c === 0 || help),
    help,
    firm,
  };
}

export type Phase = 'walk' | 'ready' | 'run' | 'swing' | 'fly' | 'fall' | 'slide' | 'landed' | 'wet';
/** Why you got wet: ran off the edge, planted the pole before the board, let go too early, not high enough on the pole, or slid back off the mud. */
export type Why = 'edge' | 'plant' | 'early' | 'low' | 'slip';
export type Ev =
  | { e: 'ready' }
  | { e: 'go' }
  | { e: 'step' }
  | { e: 'early' }
  | { e: 'plant'; q: number }
  | { e: 'grip'; n: number }
  | { e: 'top' }
  | { e: 'over' }
  | { e: 'wait' }
  | { e: 'let' }
  | { e: 'land'; at: number; flop: boolean }
  | { e: 'slip' }
  | { e: 'splash'; why: Why; x: number };

/** `climb` is a tap of the left button: a step while you run, a grip while you climb. `act` is the right one: the pole, letting go. */
export type Input = { act: boolean; climb: boolean; hold: boolean };

export type Jump = {
  d: Ditch;
  phase: Phase;
  /** Time in this phase. */
  t: number;
  /** The jumper's feet. */
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** The pole: its angle from upright (negative: leaning back to the near bank), where the hands are along it, and where they are climbing to. */
  phi: number;
  s: number;
  sTo: number;
  grips: number;
  /** How good the plant was (0 at the start of the board .. 1 at the edge). */
  q: number;
  /** The pole was pressed before the board: it sticks in the grass and you can no longer plant it. */
  early: boolean;
  /** Where the pole stuck in the grass then (metres from the near edge, like `x`). */
  stuckAt: number;
  stumble: number;
  /** How fast you run, 0..1: every tap of the run button adds to it, and it ebbs away between taps. */
  pace: number;
  holdT: number;
  /** From the run onto the pole: 0 where you stood, 1 hanging on it. And where you stood. */
  blend: number;
  px: number;
  /** Where you came down (metres from the near edge), whether the pole thumped down with you, and why you got wet. */
  at: number;
  flop: boolean;
  why: Why | null;
  /** Where the slide into the water began. */
  from: number;
  events: Ev[];
};

/** A new try at a ditch. `from`: where you stand (after the ditch before it, you walk to the start by yourself). */
export function newJump(d: Ditch, from = -RUN): Jump {
  const walk = from < -RUN - 0.05;
  return {
    d, phase: walk ? 'walk' : 'ready', t: 0, x: walk ? from : -RUN, y: 0, vx: 0, vy: 0,
    phi: 0, s: 0, sTo: 0, grips: 0, q: 0, early: false, stuckAt: 0, stumble: 0, pace: 0, holdT: 0, blend: 0, px: 0,
    at: 0, flop: false, why: null, from: 0, events: [],
  };
}

/** How fast the pole turns at this angle. */
function omega(d: Ditch, phi: number): number {
  return Math.sqrt(TOP * TOP + 2 * PULL * (1 - Math.cos(phi))) / d.slow;
}

/** A point on the pole, `s` metres from its foot. */
function onPole(d: Ditch, phi: number, s: number): { x: number; y: number } {
  return { x: d.foot + s * Math.sin(phi), y: -BED + s * Math.cos(phi) };
}

/** Where the hands are (on the pole, or where the pole will be held). */
export function hands(j: Jump): { x: number; y: number } {
  return onPole(j.d, j.phi, j.s);
}

/** Where the feet are while hanging on the pole. */
function hang(j: Jump, s = j.s, phi = j.phi): { x: number; y: number } {
  return onPole(j.d, phi, s - BODY);
}

/** Letting go at this angle with the hands this high: where the feet are and how fast they go. */
function launch(d: Ditch, phi: number, s: number) {
  const f = onPole(d, phi, s - BODY);
  // The real speed of the swing, however much the game slows it down for the youngest.
  const speed = (s - BODY / 2) * omega(d, phi) * d.slow;
  return { x: f.x, y: f.y, vx: speed * Math.cos(phi) + PUSH, vy: -speed * Math.sin(phi) + HOP };
}

/** Where a flight from here comes down, and on what. */
function comeDown(d: Ditch, p: { x: number; y: number; vx: number; vy: number }): { x: number; ok: 'water' | 'mud' | 'bank' } {
  // Down to the level of the banks.
  const disc = p.vy * p.vy + 2 * GRAV * p.y;
  if (disc >= 0) {
    const x = p.x + (p.vx * (p.vy + Math.sqrt(disc))) / GRAV;
    if (x >= d.w) return { x, ok: x < d.w + d.mud ? 'mud' : 'bank' };
  }
  // Short: on to the water.
  const deep = p.vy * p.vy + 2 * GRAV * (p.y + d.drop);
  const t = deep >= 0 ? (p.vy + Math.sqrt(deep)) / GRAV : 0;
  return { x: Math.min(d.w - 0.12, p.x + p.vx * t), ok: 'water' };
}

/** Where you would come down if you let go now (only while you may let go). */
export function aim(j: Jump): { x: number; ok: 'water' | 'mud' | 'bank' } | null {
  if (j.phase !== 'swing' || j.phi < OVER) return null;
  return comeDown(j.d, launch(j.d, j.phi, j.s));
}

/** The furthest you can still get from here without climbing on, and the angle to let go at for it (null: the bank is out of reach). */
export function reach(d: Ditch, phi: number, s: number): { x: number; phi: number } | null {
  let best: { x: number; phi: number } | null = null;
  for (let a = Math.max(OVER, phi); a < 1.5; a += 0.02) {
    const f = onPole(d, a, s - BODY);
    if (f.y <= (f.x >= d.w ? 0 : -d.drop)) break;
    const down = comeDown(d, launch(d, a, s));
    if (down.ok === 'bank' && (!best || down.x > best.x)) best = { x: down.x, phi: a };
  }
  return best;
}

function wet(j: Jump, why: Why) {
  j.phase = 'wet';
  j.t = 0;
  j.why = why;
  j.y = -j.d.drop;
  j.x = clamp(j.x, 0.25, j.d.w - 0.25);
  j.events.push({ e: 'splash', why, x: j.x });
}

function land(j: Jump, at: number, flop: boolean) {
  const d = j.d;
  j.y = 0;
  j.x = at;
  j.at = at;
  j.flop = flop;
  if (at < d.w + d.mud) {
    // On the mud: it does not hold you.
    j.phase = 'slide';
    j.t = 0;
    j.from = at;
    j.events.push({ e: 'slip' });
    return;
  }
  j.phase = 'landed';
  j.t = 0;
  j.events.push({ e: 'land', at, flop });
}

function plant(j: Jump) {
  const d = j.d;
  // Where on the board, and how fast you came: a slow run-up is a lower jump onto the pole.
  j.q = clamp(1 + j.x / d.plank) * (0.7 + 0.3 * j.pace);
  // The pole always leans back the same way (you are drawn jumping onto it from where you stood): the take-off only
  // says how high up it you land.
  const hx = -(d.foot + REACH);
  const hy = HANDS + BED;
  j.phi = Math.atan2(hx, hy);
  j.s = Math.hypot(hx, hy);
  j.sTo = Math.min(d.pole - 0.15, j.s + JUMP * (0.15 + 0.85 * j.q));
  j.px = j.x;
  j.blend = 0;
  j.holdT = 0;
  j.phase = 'swing';
  j.t = 0;
  j.events.push({ e: 'plant', q: j.q });
}

function letGo(j: Jump) {
  const d = j.d;
  const p = launch(d, j.phi, j.s);
  const down = comeDown(d, p);
  // What went wrong, if anything: could it have been done from this high?
  j.why = down.ok === 'bank' ? null : down.ok === 'mud' ? 'slip' : reach(d, j.phi, j.sTo) ? 'early' : 'low';
  j.x = p.x;
  j.y = p.y;
  j.vx = p.vx;
  j.vy = p.vy;
  j.phase = 'fly';
  j.t = 0;
  j.events.push({ e: 'let' });
}

/** The game goes on by `dt` seconds. */
export function step(j: Jump, inp: Input, dt: number) {
  const d = j.d;
  j.t += dt;
  switch (j.phase) {
    case 'walk':
      j.x = Math.min(-RUN, j.x + 3.4 * dt);
      if (j.x >= -RUN) {
        j.phase = 'ready';
        j.t = 0;
        j.events.push({ e: 'ready' });
      }
      return;
    case 'ready':
      if (inp.climb) {
        j.phase = 'run';
        j.t = 0;
        j.pace = PACE_TAP;
        j.events.push({ e: 'go' });
      }
      return;
    case 'run': {
      if (inp.climb && !j.early) {
        j.pace = Math.min(1, j.pace + PACE_TAP);
        j.events.push({ e: 'step' });
      }
      if (inp.act && !j.early) {
        if (j.x >= -d.plank) return plant(j);
        // Too early: the pole sticks in the grass. You stumble on, without it, into the ditch.
        j.early = true;
        j.stuckAt = j.x + 1.2;
        j.stumble = 0.5;
        j.pace = Math.max(j.pace, 0.5);
        j.events.push({ e: 'early' });
      }
      if (!j.early) j.pace = Math.max(PACE_MIN, j.pace - PACE_EBB * dt);
      j.stumble = Math.max(0, j.stumble - dt);
      j.vx = (SPEED * (0.25 + 0.75 * j.pace) * (j.stumble > 0 ? 0.6 : 1)) / d.slow;
      j.x += j.vx * dt;
      if (j.x > 0.12) {
        // Over the edge without the pole.
        j.phase = 'fall';
        j.t = 0;
        j.vx = Math.max(1.6, j.vx * d.slow * 0.6);
        j.vy = 0.8;
      }
      return;
    }
    case 'swing': {
      j.blend = Math.min(1, j.blend + dt / 0.22);
      let grip = inp.climb;
      if (inp.hold || d.auto) {
        j.holdT += dt;
        const every = (d.auto ? 0.3 : 0.4) * d.slow;
        if (j.holdT >= every) {
          j.holdT -= every;
          // By itself it stops a little short of the top: the last grips are yours.
          grip = grip || !d.auto || inp.hold || j.grips < Math.ceil(d.grips * 0.75);
        }
      } else j.holdT = 0;
      if (grip && j.grips < d.grips && j.phi < 1.2) {
        j.grips += 1;
        j.sTo = Math.min(d.pole - 0.15, j.sTo + d.grip);
        j.events.push({ e: 'grip', n: j.grips });
        if (j.grips === d.grips) j.events.push({ e: 'top' });
      }
      j.s = Math.min(j.sTo, j.s + 3 * dt);
      const was = j.phi;
      j.phi += omega(d, j.phi) * dt;
      if (was < OVER && j.phi >= OVER) j.events.push({ e: 'over' });
      if (inp.act) {
        if (j.phi >= OVER) return letGo(j);
        j.events.push({ e: 'wait' });
      }
      const f = hang(j);
      j.x = f.x;
      j.y = f.y;
      if (f.x >= d.w && f.y <= 0) {
        // Held on to the end: the pole thumps down on the bank, and you roll back a little.
        return land(j, f.x - 0.3, true);
      }
      if (f.y <= -d.drop || j.phi > 1.52) {
        wet(j, 'low');
      }
      return;
    }
    case 'fly':
    case 'fall': {
      j.vy -= GRAV * dt;
      j.x += j.vx * dt;
      j.y += j.vy * dt;
      if (j.x >= d.w && j.y <= 0 && j.phase === 'fly' && j.vy <= 0) {
        // Not through the side of the bank: only from above.
        if (j.y - j.vy * dt >= -0.02) return land(j, j.x, false);
      }
      if (j.y < 0 && j.x > d.w - 0.12) {
        j.x = d.w - 0.12;
        j.vx = 0;
      }
      if (j.y <= -d.drop) wet(j, j.phase === 'fall' ? (j.early ? 'plant' : 'edge') : j.why === 'early' ? 'early' : 'low');
      return;
    }
    case 'slide': {
      // Off the mud, back into the ditch.
      const q = clamp(j.t / 0.7);
      j.x = j.from + (d.w - 0.35 - j.from) * q * q;
      j.y = j.x < d.w ? -d.drop * clamp((d.w - j.x) / 0.35) : 0;
      if (q >= 1) wet(j, 'slip');
      return;
    }
    default:
      return;
  }
}

/** The pole as it is drawn: where its foot stands and where its top is. */
export function poleLine(j: Jump): { foot: { x: number; y: number }; top: { x: number; y: number } } {
  const d = j.d;
  return { foot: { x: d.foot, y: -BED }, top: onPole(d, j.phi, d.pole) };
}

/** Where the body hangs on the pole (for drawing: the feet before the blend from the run is over). */
export function hangFeet(j: Jump): { x: number; y: number } {
  const f = hang(j);
  const k = j.blend * j.blend * (3 - 2 * j.blend);
  return { x: j.px + (f.x - j.px) * k, y: f.y * k + Math.sin(Math.PI * k) * 0.25 };
}

/** A distance for the child: metres with one decimal. */
export const metres = (m: number) => Math.round(m * 10) / 10;
