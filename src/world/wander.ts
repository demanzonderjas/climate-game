import type { Pose } from './draw';

// Islanders who keep their place but are not frozen to it: they stroll a few steps around their
// spot, stand still for a while and look around. When the player comes close they stop and turn
// to face them, so talking to them works as before. Their own x and y move along, so anything
// that goes by where they stand (the talk button, the yellow arrow, bumping into them) follows.

type Spot = { x: number; y: number };
type State = {
  to: Spot | null;
  wait: number;
  facing: Pose['facing'];
  flip: boolean;
  phase: number;
  moving: boolean;
  glance: number;
};

/** Where somebody belongs: remembered the first time, so strolling never drifts them away. */
const homes = new WeakMap<Spot, Spot>();
const states = new WeakMap<Spot, State>();

export type Roam = {
  /** How far from home they may go, in world units. */
  radius: number;
  /** Walking speed, in world units a second (the player walks much faster). */
  speed: number;
  /** Can they stand here? */
  ok: (x: number, y: number) => boolean;
  /** Only left and right (behind a counter). */
  line?: boolean;
};

const NEAR = 120; // closer than this, they stop and look at you

/** Moves one islander a little; call every frame they may move. */
export function roam(who: Spot, dt: number, player: Spot, o: Roam) {
  if (!homes.has(who)) homes.set(who, { x: who.x, y: who.y });
  const home = homes.get(who)!;
  let s = states.get(who);
  if (!s) {
    s = { to: null, wait: 1 + Math.random() * 3, facing: 'down', flip: false, phase: 0, moving: false, glance: 0 };
    states.set(who, s);
  }
  const dx = player.x - who.x;
  const dy = player.y - who.y;
  if (Math.hypot(dx, dy) < NEAR) {
    // You are close: stand still and look at you.
    s.moving = false;
    s.to = null;
    s.wait = 1.5;
    s.facing = Math.abs(dx) > 30 ? 'side' : 'down';
    s.flip = dx < 0;
    return;
  }
  if (!s.to) {
    s.moving = false;
    s.wait -= dt;
    // Now and then a look to one side or the other while standing.
    s.glance -= dt;
    if (s.glance <= 0) {
      s.glance = 1.2 + Math.random() * 2.5;
      const r = Math.random();
      s.facing = r < 0.5 ? 'down' : 'side';
      s.flip = Math.random() < 0.5;
    }
    if (s.wait > 0) return;
    // Somewhere new near home, if they can stand there and get there in a straight line.
    const a = Math.random() * Math.PI * 2;
    const d = o.radius * (0.35 + Math.random() * 0.65);
    const to = { x: home.x + Math.cos(a) * d, y: o.line ? home.y : home.y + Math.sin(a) * d * 0.6 };
    const mid = { x: (who.x + to.x) / 2, y: (who.y + to.y) / 2 };
    if (o.ok(to.x, to.y) && o.ok(mid.x, mid.y)) s.to = to;
    else s.wait = 0.4;
    return;
  }
  const tx = s.to.x - who.x;
  const ty = s.to.y - who.y;
  const left = Math.hypot(tx, ty);
  const step = o.speed * dt;
  if (left <= step) {
    who.x = s.to.x;
    who.y = s.to.y;
    s.to = null;
    s.moving = false;
    s.wait = 1.5 + Math.random() * 4;
    s.glance = 0.6;
    s.facing = 'down';
    return;
  }
  who.x += (tx / left) * step;
  who.y += (ty / left) * step;
  s.moving = true;
  s.phase += dt * 8;
  s.facing = Math.abs(tx) > Math.abs(ty) * 0.8 ? 'side' : ty > 0 ? 'down' : 'up';
  s.flip = tx < 0;
}

/** How to draw them now. */
export function poseOf(who: Spot, time: number): Pose {
  const s = states.get(who);
  if (!s) return { facing: 'down', flip: false, phase: 0, moving: false, time };
  return { facing: s.facing, flip: s.flip, phase: s.phase, moving: s.moving, time };
}

/** Someone moved by other code than roam (an errand, see trip.ts): walking by (dx, dy) this frame, or standing. */
export function walkPose(who: Spot, dx: number, dy: number, dt: number) {
  let s = states.get(who);
  if (!s) {
    s = { to: null, wait: 0, facing: 'down', flip: false, phase: 0, moving: false, glance: 0 };
    states.set(who, s);
  }
  s.moving = dx !== 0 || dy !== 0;
  if (!s.moving) {
    s.facing = 'down';
    return;
  }
  s.phase += dt * 8;
  s.facing = Math.abs(dx) > Math.abs(dy) * 0.8 ? 'side' : dy > 0 ? 'down' : 'up';
  s.flip = dx < 0;
}
