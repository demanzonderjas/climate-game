import { ellipse } from './draw';
import type { P } from './geo';

// Raised ground: a patch of grass that stands higher than the land around it (a terp, a mound, a knoll).
// The world is drawn from above and a little to the front, so height shows as a shift upwards: whatever
// stands on it is drawn `lift` higher than where its feet are on the map, and the near slope shows as a
// shaded band below the top. The top is flat, the slope falls away smoothly to the foot.

export type Rise = { x: number; y: number; rx: number; ry: number; rise: number };

/**
 * Long raised ground (a dike, a bank): a crest that runs from west to east along `line`, `foot` wide on each
 * side at the bottom. How high it is can change along the way (`rise`: a low stretch, the ends that run out);
 * `most` is the highest it gets anywhere. `top` is the share of the foot that the flat crest takes.
 */
export type Ridge = { line: P[]; foot: number; top: number; most: number; rise: (x: number) => number };

/** Blends two colours (`#rrggbb` or `rgb(r,g,b)`, as `tone` gives them) into `#rrggbb`, so blends can be blended again. */
export function blend(a: string, b: string, p: number): string {
  return mix(a, b, p);
}

function mix(a: string, b: string, p: number): string {
  const rgb = (c: string) => (c.startsWith('#') ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) : (c.match(/\d+/g) ?? []).slice(0, 3).map(Number));
  const [ca, cb] = [rgb(a), rgb(b)];
  const q = Math.min(1, Math.max(0, p));
  return '#' + ca.map((v, i) => Math.round(v + (cb[i] - v) * q).toString(16).padStart(2, '0')).join('');
}

/** Up to this share of the radius the top is flat; from there the slope runs down to the foot. */
const TOP = 0.5;

/** How high (0-1) the ground stands at a distance `d` from the middle (1 = the foot). */
export function riseShape(d: number, top = TOP): number {
  if (d <= top) return 1;
  if (d >= 1) return 0;
  return 0.5 + 0.5 * Math.cos((Math.PI * (d - top)) / (1 - top));
}

/** The other way round: at what distance from the middle the ground stands `f` (0-1) high. */
function riseReach(f: number, top = TOP): number {
  return top + ((1 - top) * Math.acos(Math.max(-1, Math.min(1, 2 * f - 1)))) / Math.PI;
}

/** Where the middle of a ridge's crest lies at `x` (on the map, not raised). */
export function crestAt(r: Ridge, x: number): number {
  const line = r.line;
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1];
    const [bx, by] = line[i];
    if (x <= bx || i === line.length - 1) return ay + (by - ay) * Math.min(1, Math.max(0, (x - ax) / (bx - ax || 1)));
  }
  return line[0][1];
}

/** How much higher than the plain grass a ridge makes the ground at (x, y). */
export function ridgeLift(r: Ridge, x: number, y: number): number {
  if (x < r.line[0][0] || x > r.line[r.line.length - 1][0]) return 0;
  const d = Math.abs(y - crestAt(r, x)) / r.foot;
  return d < 1 ? r.rise(x) * riseShape(d, r.top) : 0;
}

/** How much higher than the plain grass the ground is at (x, y). */
export function liftAt(rises: Rise[], x: number, y: number): number {
  let lift = 0;
  for (const r of rises) {
    const d = Math.hypot((x - r.x) / r.rx, (y - r.y) / r.ry);
    if (d < 1) lift = Math.max(lift, r.rise * riseShape(d));
  }
  return lift;
}

/**
 * Where on the ground a point lies that is seen at (x, y) on the screen: on a rise that is further
 * down the map (the ground is drawn higher than it lies). Of the places that are drawn there, the one
 * nearest the front wins: the back slope is hidden behind the top.
 */
export function groundUnder(lift: (x: number, y: number) => number, most: number, x: number, y: number): number {
  if (!most) return y;
  for (let gy = y + most; gy > y; gy -= 1.5) if (gy - lift(x, gy) <= y) return gy;
  return y;
}

/**
 * A rise of grass. Its outline is the stack of slices from the foot to the top, each a little smaller and
 * higher; all of it is shaded at once, from dark at the near foot to light at the edge of the top, so the
 * near slope shows as one smooth band. The top is flat and light. The light comes from the top left: the
 * left flank is a little lighter, the right darker, and the shadow falls to the bottom right.
 */
export function drawRise(ctx: CanvasRenderingContext2D, r: Rise, colour: string, shade = '#2f4a1c') {
  const top = r.y - r.rise;
  // As #rrggbb, so a see-through version can be made by adding two digits.
  const dark = mix(shade, shade, 0);
  ctx.save();
  // Its shadow on the grass.
  ctx.fillStyle = dark + '38';
  ellipse(ctx, r.x + r.rx * 0.06, r.y + r.ry * 0.12, r.rx * 1.04, r.ry * 1.03);
  ctx.fill();
  // The whole body as one shape.
  const body = new Path2D();
  const slices = Math.max(12, Math.ceil(r.rise / 1.5));
  for (let i = 0; i <= slices; i++) {
    const f = i / slices;
    const d = riseReach(f);
    body.ellipse(r.x, r.y - r.rise * f, r.rx * d, r.ry * d, 0, 0, Math.PI * 2);
    body.closePath();
  }
  // Up and down: the back slope (seen over the top) a little in the shade, the near slope from light at
  // the top's edge to dark at its foot.
  const back = r.y - r.ry;
  const edge = top + r.ry * TOP;
  const foot = r.y + r.ry;
  const span = foot - (back - r.rise);
  const at = (y: number) => Math.min(1, Math.max(0, (y - (back - r.rise)) / span));
  const v = ctx.createLinearGradient(0, back - r.rise, 0, foot);
  v.addColorStop(0, mix(colour, dark, 0.16));
  v.addColorStop(at(edge - 2), mix(colour, '#ffffff', 0.06));
  v.addColorStop(at(edge + 4), mix(colour, dark, 0.12));
  v.addColorStop(at(edge + (foot - edge) * 0.55), mix(colour, dark, 0.3));
  v.addColorStop(1, mix(colour, dark, 0.5));
  ctx.fillStyle = v;
  ctx.fill(body, 'nonzero');
  // Left and right.
  const hz = ctx.createLinearGradient(r.x - r.rx, 0, r.x + r.rx, 0);
  hz.addColorStop(0, 'rgba(255,255,255,.14)');
  hz.addColorStop(0.45, 'rgba(255,255,255,0)');
  hz.addColorStop(1, dark + '29');
  ctx.fillStyle = hz;
  ctx.fill(body, 'nonzero');
  // The flat top, lit most at the back left.
  const t = ctx.createRadialGradient(r.x - r.rx * 0.18, top - r.ry * 0.2, 0, r.x, top, r.rx * TOP);
  t.addColorStop(0, mix(colour, '#ffffff', 0.16));
  t.addColorStop(1, mix(colour, '#ffffff', 0.05));
  ctx.save();
  ctx.translate(0, top);
  ctx.scale(1, r.ry / r.rx);
  ctx.translate(0, -top);
  ctx.fillStyle = t;
  ctx.beginPath();
  ctx.arc(r.x, top, r.rx * (TOP + 0.03), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // The edge of the top, where the slope starts: it catches the light, most at the back.
  ctx.lineCap = 'round';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,255,255,.3)';
  ctx.beginPath();
  ctx.ellipse(r.x, top, r.rx * (TOP + 0.03), r.ry * (TOP + 0.03), 0, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.2)';
  ctx.beginPath();
  ctx.ellipse(r.x, top, r.rx * (TOP + 0.03), r.ry * (TOP + 0.03), 0, Math.PI * 0.06, Math.PI * 0.94);
  ctx.stroke();
  ctx.restore();
}

/**
 * A ridge of grass, drawn between x0 and x1 (the part in view). Like a rise, as a stack of slices from the
 * foot to the crest, each one a band along the line, a little narrower and higher; the slope that faces you
 * is darker the lower it lies, the flat crest is light. `colour` is the grass; give `clip` to draw only a strip
 * across it (a path that climbs over it), in that strip's own colour.
 */
export function drawRidge(ctx: CanvasRenderingContext2D, r: Ridge, colour: string, x0: number, x1: number, clip?: [number, number]) {
  const a = Math.max(x0, r.line[0][0]);
  const b = Math.min(x1, r.line[r.line.length - 1][0]);
  if (a >= b) return;
  const dark = '#2f4a1c';
  const xs: number[] = [];
  for (let x = a; x < b; x += 10) xs.push(x);
  xs.push(b);
  const crest = xs.map((x) => crestAt(r, x));
  const high = xs.map((x) => r.rise(x));
  ctx.save();
  if (clip) {
    ctx.beginPath();
    ctx.rect(clip[0], -1e5, clip[1] - clip[0], 2e5);
    ctx.clip();
  } else {
    // Its shadow on the grass in front.
    ctx.fillStyle = 'rgba(38,58,22,.2)';
    ctx.beginPath();
    xs.forEach((x, i) => (i ? ctx.lineTo(x, crest[i] + r.foot * 0.6) : ctx.moveTo(x, crest[i] + r.foot * 0.6)));
    for (let i = xs.length - 1; i >= 0; i--) ctx.lineTo(xs[i], crest[i] + r.foot * 1.12);
    ctx.closePath();
    ctx.fill();
  }
  const slices = Math.max(12, Math.ceil(r.most / 1.2));
  for (let k = 0; k <= slices; k++) {
    const f = k / slices;
    const d = riseReach(f, r.top) * r.foot;
    ctx.fillStyle = mix(mix(colour, dark, 0.48), mix(colour, '#ffffff', 0.04), Math.pow(f, 0.8));
    ctx.beginPath();
    xs.forEach((x, i) => (i ? ctx.lineTo(x, crest[i] - high[i] * f - d) : ctx.moveTo(x, crest[i] - high[i] * f - d)));
    for (let i = xs.length - 1; i >= 0; i--) ctx.lineTo(xs[i], crest[i] - high[i] * f + d);
    ctx.closePath();
    ctx.fill();
  }
  // The crest catches the light, and its edges a little more.
  const half = r.foot * r.top;
  const along = (dy: number) => {
    ctx.beginPath();
    xs.forEach((x, i) => (i ? ctx.lineTo(x, crest[i] - high[i] + dy) : ctx.moveTo(x, crest[i] - high[i] + dy)));
  };
  ctx.lineJoin = 'round';
  ctx.lineCap = 'butt';
  ctx.strokeStyle = mix(colour, '#ffffff', 0.14);
  ctx.lineWidth = half * 1.2;
  along(-half * 0.15);
  ctx.stroke();
  // Behind the crest the ground drops away: a dark edge there, then the light rim of the crest.
  ctx.strokeStyle = 'rgba(30,46,18,.32)';
  ctx.lineWidth = 4;
  along(-half - 3);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.34)';
  ctx.lineWidth = 3;
  along(-half);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.22)';
  along(half + 1);
  ctx.stroke();
  ctx.restore();
}
