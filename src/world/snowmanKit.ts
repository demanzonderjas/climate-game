// The snowman you build yourself on IJseiland: what it is made of, how its pieces fit together, and how it is
// drawn in the world. The screen where you build it is BuildSnowman.tsx; the engine (ice.ts) keeps it and lets it
// stand on the island.
//
// A snowman is a stack of snowballs with things stuck on. Everything is measured in "balls": 1 is the radius
// of the biggest ball you can roll. `x` is to the right of the middle, `y` is up from the ground.

/** One thing on the snowman: its picture, where its middle is, and how wide it is. */
export type Part = {
  art: string;
  x: number;
  y: number;
  w: number;
  /** Mirrored: an arm on the right side, a nose that points right. */
  flip?: boolean;
  /** A hat that sat down on the head. */
  top?: boolean;
  /** A scarf goes round a neck: between this ball and the one above it. Its back half is behind the upper ball. */
  neck?: number;
};
/** `balls`: the radius of each ball, the bottom one first. */
export type Snowman = { balls: number[]; parts: Part[] };

/** How many balls make a snowman, and how small and how big a ball can be. */
export const BALLS = 3;
export const R_MIN = 0.42;
export const R_MAX = 1;
export const BALL = 'pop-bal';
/** A ball sinks into the one under it: their middles are this part of their two radii apart. */
const STACK = 0.8;
/** How far from the middle of a ball (in its radii) a thing still counts as put on the snowman. */
const REACH = 2.4;
/** The tallest a snowman gets without a hat, and with room for one. */
export const TALLEST = R_MAX * 0.92 + R_MAX * 2 * STACK * (BALLS - 1) + R_MAX;
export const ROOM = TALLEST + 1.25;

/**
 * A kind of thing you can put on. `w`: how wide, as a part of the radius of the ball it is put on, so it fits
 * a small head as well as a big belly. `ratio`: how tall its picture is for its width (the pictures are cut
 * tight around what they show, see scripts/art/manifest.mjs).
 */
export type Kind = {
  id: string;
  w: number;
  ratio: number;
  /** It points left (an arm, a nose): on the right half of the snowman it is mirrored. */
  side?: boolean;
  /** A hat: on the top ball it sits down on the head by itself, its bottom edge this far (in radii) under the top. */
  top?: number;
  /** A scarf: it goes round the nearest neck. The part of its picture above this line (0-1) is the back of the loop. */
  wrap?: number;
  /** Knitted: it comes in the colours of TINTS. */
  tint?: boolean;
};
export const KINDS: Kind[] = [
  { id: 'pop-kool', w: 0.36, ratio: 0.95 },
  { id: 'pop-neus', w: 0.82, ratio: 0.555, side: true },
  { id: 'pop-tak', w: 1.45, ratio: 1.062, side: true },
  { id: 'pop-want', w: 0.66, ratio: 1.015, side: true, tint: true },
  { id: 'pop-hoed', w: 1.6, ratio: 0.909, top: 0.3 },
  { id: 'pop-muts', w: 1.72, ratio: 0.956, top: 0.4, tint: true },
  { id: 'pop-emmer', w: 1.5, ratio: 1.099, top: 0.42 },
  { id: 'pop-sjaal', w: 0, ratio: 0.833, wrap: 0.27, tint: true },
  { id: 'pop-dennenappel', w: 0.4, ratio: 1.111 },
  { id: 'pop-bezem', w: 1.7, ratio: 1.026, side: true },
];
/** The colours of the knitwear: red is the picture itself, the others are made from it (`<id>-<colour>`). */
export const TINTS = ['', 'blauw', 'groen', 'geel'] as const;
export type Tint = (typeof TINTS)[number];

export function kindOf(art: string): Kind | undefined {
  return KINDS.find((k) => art === k.id || (k.tint && art.startsWith(`${k.id}-`)));
}
export const tinted = (k: Kind, tint: Tint): string => (k.tint && tint ? `${k.id}-${tint}` : k.id);
/** Every picture a snowman can be made of (for the engine to load). */
export const SNOWMAN_ART = [BALL, ...KINDS.flatMap((k) => (k.tint ? TINTS.map((c) => tinted(k, c)) : [k.id]))];

/** Each ball is at most this part of the ball under it, so a snowman gets smaller going up. */
const STEP = 0.8;
/**
 * How big the next ball on the pile may be (the sizer): `hi` keeps it smaller than the ball under it, `lo`
 * makes it big enough to look like a step and leaves room for the smaller balls that still go on top.
 */
export function sizeFor(balls: number[]): { lo: number; hi: number } {
  const i = balls.length;
  const hi = i === 0 ? R_MAX : Math.max(R_MIN, balls[i - 1] * STEP);
  const room = R_MIN / STEP ** Math.max(0, BALLS - 1 - i);
  return { lo: Math.min(hi, Math.max(room, hi * 0.7)), hi };
}

/** How high the middle of each ball is above the ground. */
export function centres(balls: number[]): number[] {
  const out: number[] = [];
  balls.forEach((r, i) => out.push(i === 0 ? r * 0.92 : out[i - 1] + (balls[i - 1] + r) * STACK));
  return out;
}

/** How tall the stack of balls is. */
export function tall(balls: number[]): number {
  return balls.length ? centres(balls)[balls.length - 1] + balls[balls.length - 1] : 0;
}

/** The neck between ball `i` and the one above it: how high it is, and half its width. */
function neck(balls: number[], i: number): { y: number; half: number } {
  const cs = centres(balls);
  const [r1, r2] = [balls[i], balls[i + 1]];
  const d = cs[i + 1] - cs[i];
  // Where the two circles cut each other, measured up from the lower one's middle.
  const a = (d * d + r1 * r1 - r2 * r2) / (2 * d);
  return { y: cs[i] + a, half: Math.sqrt(Math.max(0.01, r1 * r1 - a * a)) };
}

/**
 * Where a thing ends up when it is let go at (x, y): on the ball it is nearest to, as big as fits that ball.
 * A hat let go on the head sits down on it, a scarf goes round the nearest neck, an arm points away from the
 * middle. Let go beside the snowman it is nowhere: null.
 */
export function place(balls: number[], art: string, x: number, y: number): Part | null {
  const k = kindOf(art);
  if (!k || !balls.length) return null;
  const cs = centres(balls);
  let b = -1;
  // Beside a ball counts too, as far as an arm reaches: a mitten goes on the end of a branch.
  let best = REACH;
  balls.forEach((r, i) => {
    const d = Math.hypot(x, y - cs[i]) / r;
    if (d < best) {
      best = d;
      b = i;
    }
  });
  if (b < 0) return null;
  const r = balls[b];
  if (k.wrap !== undefined) {
    if (balls.length < 2) return null;
    // The neck nearest to where it was let go.
    let n = 0;
    for (let i = 1; i < balls.length - 1; i++) if (Math.abs(neck(balls, i).y - y) < Math.abs(neck(balls, n).y - y)) n = i;
    const at = neck(balls, n);
    const w = at.half * 3.1;
    // The loop of the scarf lies round the neck; its end hangs down from there.
    return { art, x: at.half * 0.08, y: at.y + at.half * 0.1 - w * k.ratio * (0.5 - k.wrap), w, neck: n };
  }
  const w = k.w * r;
  if (k.top !== undefined && b === balls.length - 1 && y > cs[b] - r * 0.1) {
    return { art, x: 0, y: cs[b] + r - k.top * r + (w * k.ratio) / 2, w, top: true };
  }
  return { art, x, y, w, ...(k.side && x > 0 ? { flip: true } : {}) };
}

/** A snowman from a save, or null when it is not one (a save from another version, a half-built one). */
export function validSnowman(v: unknown): Snowman | null {
  const m = v as Snowman | null;
  if (!m || !Array.isArray(m.balls) || !Array.isArray(m.parts) || m.balls.length !== BALLS) return null;
  if (!m.balls.every((r) => typeof r === 'number' && r >= R_MIN - 0.01 && r <= R_MAX + 0.01)) return null;
  return { balls: m.balls, parts: m.parts.filter((p) => p && kindOf(p.art) && [p.x, p.y, p.w].every(Number.isFinite)) };
}

/**
 * Draws a snowman on a canvas with its foot at (x, y); `u` is how many pixels a ball's biggest radius is.
 * `melt` (0-1): thawing, it sags and gets wider. `img` gives the loaded picture for an id.
 */
export function drawSnowman(ctx: CanvasRenderingContext2D, img: (id: string) => HTMLImageElement | undefined, man: Snowman, x: number, y: number, u: number, melt = 0) {
  const cs = centres(man.balls);
  const pic = (id: string, px: number, py: number, w: number, h: number, flip?: boolean, from = 0, to = 1) => {
    const im = img(id);
    if (!im || !im.naturalWidth) return;
    ctx.save();
    ctx.translate(px * u, -py * u);
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(im, 0, im.naturalHeight * from, im.naturalWidth, im.naturalHeight * (to - from), (-w / 2) * u, (-h / 2 + h * from) * u, w * u, h * (to - from) * u);
    ctx.restore();
  };
  const part = (p: Part, from = 0, to = 1) => {
    const k = kindOf(p.art);
    if (k) pic(p.art, p.x, p.y, p.w, p.w * k.ratio, p.flip, from, to);
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1 + melt * 0.16, 1 - melt * 0.34);
  man.balls.forEach((r, i) => {
    pic(BALL, 0, cs[i], r * 2, r * 2);
    // The back of a scarf round this ball's neck: the ball above covers its middle.
    for (const p of man.parts) if (p.neck === i) part(p);
  });
  for (const p of man.parts) {
    const k = kindOf(p.art);
    if (p.neck !== undefined && k?.wrap !== undefined) part(p, k.wrap, 1);
    else part(p);
  }
  ctx.restore();
}
