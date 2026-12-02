import { play } from '../lib/sound';

// A game of tag: little animals that amble about, run from you when you come close (a bit slower than
// you, so you can catch them), and jump past you when they are cornered. You catch one by running into it.
// Used for the ladybugs on the farm (farm.ts) and the young animals on IJseiland (isle.ts).

/** One runner. `dir`: the way it ambles; `vx`: the way it looks; `side`: the side it slides along a wall; `hop`: when it last jumped. */
export type Runner = { x: number; y: number; dir: number; vx: number; side: number; hop: number };

export type TagRules = {
  /** May it be here? (Only where you can stand too, so you can always get to it.) */
  free: (x: number, y: number) => boolean;
  /** Its patch: outside it, it heads back to `home`. */
  inside: (x: number, y: number) => boolean;
  home: [number, number];
  /** How close you may come before it runs, and how close is caught. */
  scare: number;
  catch: number;
  /** World units per second: ambling, running away (a bit slower than you), and a startled hop. */
  walk: number;
  run: number;
  hopSpeed: number;
  /** How long a hop lasts. */
  hop: number;
};

/** A runner a little away from where it started, when it is caught: the caller handles that. */
export const runner = (x: number, y: number, dir: number, side: number, hop: number): Runner => ({ x, y, dir, vx: Math.cos(dir) || 1, side, hop });

/** One frame for one runner, with the player at `p`. True when the player touched it: caught. */
export function scurry(b: Runner, dt: number, p: { x: number; y: number }, t: number, r: TagRules): boolean {
  const d = Math.hypot(b.x - p.x, b.y - p.y);
  if (d < r.catch) return true;
  const [hx, hy] = r.home;
  // Somewhere it may not be (it started in a shadow, or you pushed past): out the nearest way, home.
  if (!r.free(b.x, b.y)) {
    const k = Math.hypot(hx - b.x, hy - b.y) || 1;
    b.x += ((hx - b.x) / k) * r.run * dt;
    b.y += ((hy - b.y) / k) * r.run * dt;
    return false;
  }
  const hopping = t - b.hop < r.hop;
  // Where it wants to go: away from you when you are close, otherwise wherever it fancies.
  let want: number;
  let speed: number;
  if (hopping) {
    want = b.dir;
    speed = r.hopSpeed;
  } else if (d < r.scare) {
    want = Math.atan2(b.y - p.y, b.x - p.x);
    speed = r.run;
  } else {
    b.dir += (Math.random() - 0.5) * dt * 3;
    want = b.dir;
    speed = r.walk;
  }
  // Out of its patch: home again.
  if (!r.inside(b.x, b.y)) want = Math.atan2(hy - b.y, hx - b.x);
  // The first way that is open, trying straight on and then a little more to either side each time,
  // sticking to the side it chose last (so it slides along a fence instead of shaking in front of it).
  let went = false;
  for (let n = 0; n <= 6 && !went; n++) {
    for (const side of n === 0 ? [0] : [b.side, -b.side]) {
      const a = want + side * n * 0.45;
      const nx = b.x + Math.cos(a) * speed * dt;
      const ny = b.y + Math.sin(a) * speed * dt;
      if (!r.free(nx, ny) || (!r.inside(nx, ny) && r.inside(b.x, b.y))) continue;
      b.x = nx;
      b.y = ny;
      if (!hopping && d >= r.scare) b.dir = a;
      if (side) b.side = side;
      // It looks the way it goes, but only turns round for a clear change of direction.
      const vx = Math.cos(a);
      if (Math.abs(vx) > 0.35) b.vx = vx;
      went = true;
      break;
    }
  }
  // Trapped with you right there: a startled jump past you, to wherever there is room.
  if (!went && !hopping && d < r.scare) {
    b.side = -b.side;
    b.dir = want + (Math.PI / 2) * b.side;
    b.hop = t;
    play('flip');
  } else if (went && d < r.catch + 30 && !hopping && Math.random() < dt * 1.2) {
    // Very close: now and then a startled hop to the side.
    b.dir = want + (0.9 + Math.random() * 0.5) * b.side;
    b.hop = t;
    play('flip');
  }
  return false;
}
