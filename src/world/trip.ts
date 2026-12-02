import { walkPose } from './wander';

// A helper on the farm who takes what you hand them into their own house: Ruud carries the crate of meat
// into his butcher's, Anna carries the flour into her kitchen. They walk to their door with it, go in
// (out of sight), and a while later come out again (Anna with the bread) and walk back to their spot.
// Their own x and y move along, so the talk button and the yellow arrow follow them.

type Spot = { x: number; y: number };

export type Trip = {
  who: Spot;
  home: [number, number];
  door: [number, number];
  /** What they hold on the way in, and on the way back (a picture, or null for empty hands). */
  carryIn: string | null;
  carryOut: string | null;
  stage: 'in' | 'inside' | 'out';
  /** Seconds inside; Infinity until `letOut`. */
  wait: number;
  /** When they are through the door, and when they are back at their spot. */
  onInside?: () => void;
  onHome?: () => void;
};

/** Walking speed (the player walks faster). */
const SPEED = 110;
/** Where somebody inside a house is kept: far out of sight, so nothing draws or offers them. */
const AWAY = -99999;

export function startTrip(t: Omit<Trip, 'stage'>): Trip {
  return { ...t, stage: 'in' };
}

/** Moves the trip on by dt seconds. Returns false once they are back at their spot (the trip is over). */
export function stepTrip(t: Trip, dt: number): boolean {
  const w = t.who;
  if (t.stage === 'inside') {
    t.wait -= dt;
    if (t.wait > 0) return true;
    t.stage = 'out';
    [w.x, w.y] = t.door;
    return true;
  }
  const [tx, ty] = t.stage === 'in' ? t.door : t.home;
  const dx = tx - w.x;
  const dy = ty - w.y;
  const d = Math.hypot(dx, dy);
  const step = SPEED * dt;
  if (d > step) {
    w.x += (dx / d) * step;
    w.y += (dy / d) * step;
    walkPose(w, dx, dy, dt);
    return true;
  }
  w.x = tx;
  w.y = ty;
  walkPose(w, 0, 0, dt);
  if (t.stage === 'in') {
    t.stage = 'inside';
    w.y = AWAY;
    t.onInside?.();
    return true;
  }
  t.onHome?.();
  return false;
}

/** Lets someone who waits inside (wait: Infinity) come out again, now holding `carryOut`. */
export function letOut(t: Trip, carryOut: string | null) {
  t.carryOut = carryOut;
  if (t.stage === 'inside') t.wait = 0;
}

/** What they hold now, or null (also while inside). */
export function tripCarry(t: Trip): string | null {
  return t.stage === 'in' ? t.carryIn : t.stage === 'out' ? t.carryOut : null;
}

/** Back to their spot at once (a debug jump, a reset). */
export function endTrip(t: Trip) {
  [t.who.x, t.who.y] = t.home;
  walkPose(t.who, 0, 0, 0);
}
