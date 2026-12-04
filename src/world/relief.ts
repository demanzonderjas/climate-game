import { ellipse, mix } from './draw';
import type { P, Two } from './geo';
import { blend, type Rise } from './rise';

// The lie of the land on a cold island: a glacier, rolling snow hills, sheets of bare ice and rocks
// that poke through the snow. Everything is flat on the ground (you walk over it); light falls from
// the top left, so the shade lies to the bottom right. Every colour is [sick, healthy], like the theme.

type Hill = { x: number; y: number; rx: number; ry: number };

/**
 * A glacier: raised ice (rise.ts) with a wall of ice at its front. `high`: how high its top is above the land;
 * `wall`: how far the front wall reaches into it on the map (steep: little); `ramps`: where it runs up gently
 * instead (a slope of snow where the path goes up onto it), `w` to each side of `x`, `depth` deep.
 */
type Glacier = {
  outline: P[];
  cap: P[];
  cracks: P[][];
  high?: number;
  wall?: number;
  ramps?: { x: number; w: number; depth: number }[];
};

/** The glacier's outline as drawn (smoothed), measured in columns: for each x, its north and south edge. */
type Columns = { x0: number; step: number; north: number[]; south: number[] };
const COL = 8;
const columns = new WeakMap<Glacier, Columns>();

function columnsOf(gl: Glacier): Columns {
  let c = columns.get(gl);
  if (c) return c;
  // The same curve as `smooth`: through the middles of the corners, bending towards the corners.
  const pts = gl.outline;
  const n = pts.length;
  const mid = (i: number): P => {
    const a = pts[i % n];
    const b = pts[(i + 1) % n];
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  };
  const line: P[] = [];
  let from = mid(n - 1);
  for (let i = 0; i < n; i++) {
    const to = mid(i);
    const [cx, cy] = pts[i];
    for (let k = 0; k < 10; k++) {
      const u = k / 10;
      line.push([(1 - u) ** 2 * from[0] + 2 * (1 - u) * u * cx + u * u * to[0], (1 - u) ** 2 * from[1] + 2 * (1 - u) * u * cy + u * u * to[1]]);
    }
    from = to;
  }
  const xs = line.map((p) => p[0]);
  const x0 = Math.floor(Math.min(...xs));
  const x1 = Math.ceil(Math.max(...xs));
  const north: number[] = [];
  const south: number[] = [];
  for (let x = x0; x <= x1; x += COL) {
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < line.length; i++) {
      const [ax, ay] = line[i];
      const [bx, by] = line[(i + 1) % line.length];
      if ((ax <= x && bx >= x) || (bx <= x && ax >= x)) {
        const y = ax === bx ? Math.max(ay, by) : ay + ((by - ay) * (x - ax)) / (bx - ax);
        lo = Math.min(lo, y);
        hi = Math.max(hi, y);
      }
    }
    north.push(lo);
    south.push(hi);
  }
  c = { x0, step: COL, north, south };
  columns.set(gl, c);
  return c;
}

const smoothstep = (q: number) => {
  const e = Math.min(1, Math.max(0, q));
  return e * e * (3 - 2 * e);
};

/** How far the front of the glacier reaches into it at `x` before its top is reached. */
function wallAt(gl: Glacier, x: number): number {
  let w = gl.wall ?? 34;
  for (const r of gl.ramps ?? []) w += (r.depth - w) * smoothstep(1 - Math.abs(x - r.x) / r.w);
  return w;
}

/** How much higher than the land the glacier makes the ground at (x, y). */
export function glacierLift(gl: Glacier, x: number, y: number): number {
  const high = gl.high ?? 0;
  if (!high) return 0;
  const c = columnsOf(gl);
  const i = Math.round((x - c.x0) / c.step);
  if (i < 0 || i >= c.south.length) return 0;
  const [n, s] = [c.north[i], c.south[i]];
  if (!(y >= n && y <= s)) return 0;
  return high * smoothstep((s - y) / wallAt(gl, x));
}

/** Where the foot of the glacier's front wall lies at `x` (on the map), or null where there is no glacier. */
export function glacierFoot(gl: Glacier, x: number): number | null {
  const c = columnsOf(gl);
  const i = Math.round((x - c.x0) / c.step);
  return i < 0 || i >= c.south.length || !Number.isFinite(c.south[i]) ? null : c.south[i];
}

export type Relief = {
  /** The glacier: an outline (smoothed), with crevasses as lines across it. */
  glacier?: Glacier;
  hills?: Hill[];
  /** Snow drifted against the foot of the mountains: like hills, but drawn over the glacier. */
  drifts?: Hill[];
  ice?: { x: number; y: number; rx: number; ry: number; tilt?: number }[];
  rocks?: { x: number; y: number; r: number }[];
};

const C = {
  shade: ['#9fabb2', '#bcd7ea'] as Two,
  slope: ['#5f6d75', '#5a86ad'] as Two,
  hill: ['#c9d1d5', '#ffffff'] as Two,
  hillEdge: ['#b8c2c7', '#dcecf6'] as Two,
  iceFront: ['#75919f', '#6fb3dc'] as Two,
  iceDeep: ['#8ea3ad', '#8ccbee'] as Two,
  ice: ['#a9c0cc', '#bfe6fa'] as Two,
  iceTop: ['#c3ced3', '#e2f5ff'] as Two,
  crack: ['#6f8590', '#4f9acb'] as Two,
  sheet: ['#a9bcc5', '#aee0f7'] as Two,
  sheetEdge: ['#97aab3', '#8fcdec'] as Two,
  rock: ['#6e6a66', '#6f7782'] as Two,
  rockDark: ['#55524f', '#525a66'] as Two,
};

/** A smooth closed path through the middles of the corners. */
function smooth(points: P[], dx = 0, dy = 0): Path2D {
  const p = new Path2D();
  const n = points.length;
  const mid = (i: number): P => {
    const a = points[i % n];
    const b = points[(i + 1) % n];
    return [(a[0] + b[0]) / 2 + dx, (a[1] + b[1]) / 2 + dy];
  };
  const start = mid(n - 1);
  p.moveTo(start[0], start[1]);
  for (let i = 0; i < n; i++) {
    const m = mid(i);
    p.quadraticCurveTo(points[i][0] + dx, points[i][1] + dy, m[0], m[1]);
  }
  p.closePath();
  return p;
}

/** A snow hill: a blue shade to the bottom right, a round body, and a glint where the light hits. */
function drawHill(ctx: CanvasRenderingContext2D, hl: Hill, c: (two: Two) => string, h: number) {
  // Gradients are round, so squash the drawing to make them follow the oval.
  const k = hl.ry / hl.rx;
  ctx.save();
  ctx.translate(hl.x, hl.y);
  ctx.scale(1, k);
  const shade = c(C.shade);
  const sg = ctx.createRadialGradient(hl.rx * 0.12, hl.rx * 0.2, hl.rx * 0.6, hl.rx * 0.12, hl.rx * 0.2, hl.rx * 1.08);
  sg.addColorStop(0, shade);
  sg.addColorStop(1, shade.replace('rgb(', 'rgba(').replace(')', ',0)'));
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(hl.rx * 0.12, hl.rx * 0.2, hl.rx * 1.08, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(-hl.rx * 0.3, -hl.rx * 0.35, 0, 0, 0, hl.rx);
  g.addColorStop(0, c(C.hill));
  g.addColorStop(0.55, c(C.hill));
  g.addColorStop(1, c(C.hillEdge));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, hl.rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = `rgba(255,255,255,${0.5 + h * 0.4})`;
  ctx.lineWidth = Math.max(4, hl.ry * 0.07);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.ellipse(hl.x, hl.y, hl.rx * 0.8, hl.ry * 0.72, 0, Math.PI * 1.08, Math.PI * 1.45);
  ctx.stroke();
}

type View = (x: number, y: number, pad?: number) => boolean;
type Lift = (x: number, y: number) => number;

/**
 * The snow hills as raised ground (rise.ts): the engine draws them, and what stands on them stands higher.
 * How high a hill is goes with how big it is. Each comes with its snow colour and the blue of its shade.
 */
export function hillRises(r: Relief): (Rise & { colour: Two; shade: Two })[] {
  return (r.hills ?? []).map((hl) => ({ ...hl, rise: Math.round(Math.min(72, hl.ry * 0.5)), colour: C.hill, shade: C.slope }));
}

/** Draws the relief under paths and ponds; `h` is how healthy the island is (0-1), `t` the time. */
export function drawRelief(ctx: CanvasRenderingContext2D, r: Relief, h: number, t: number, inView: View, lift: Lift = () => 0) {
  const c = (two: Two) => mix(two[0], two[1], h);
  ctx.save();
  // (The hills are raised ground: the engine draws them, see hillRises.)

  // The glacier: raised ice, its top `high` above the land. In front a wall of blue ice (a slope of snow where
  // the path goes up), on top the ice, snow higher up, and crevasses.
  const gl = r.glacier;
  if (gl) {
    const high = gl.high ?? 0;
    const cl = columnsOf(gl);
    const cols = cl.north.map((n, i) => ({ x: cl.x0 + i * cl.step, n, s: cl.south[i] })).filter((k) => Number.isFinite(k.n));
    const wall = cols.map((k) => wallAt(gl, k.x));
    // The top: where the wall ends, raised.
    const topS = cols.map((k, i) => Math.max(k.n, k.s - wall[i]) - high);
    const body = new Path2D();
    cols.forEach((k, i) => (i ? body.lineTo(k.x, k.n - high) : body.moveTo(k.x, k.n - high)));
    for (let i = cols.length - 1; i >= 0; i--) body.lineTo(cols[i].x, topS[i]);
    body.closePath();
    // The front: from the foot on the land up to the top.
    const face = new Path2D();
    cols.forEach((k, i) => (i ? face.lineTo(k.x, topS[i]) : face.moveTo(k.x, topS[i])));
    for (let i = cols.length - 1; i >= 0; i--) face.lineTo(cols[i].x, cols[i].s);
    face.closePath();

    ctx.fillStyle = c(C.shade);
    ctx.fill(smooth(gl.outline, 16, 22));
    // The wall in slices, each a little further in and higher: dark at the foot, lighter towards the top.
    const slices = Math.max(8, Math.ceil(high / 1.5));
    for (let q = 0; q <= slices; q++) {
      const f = q / slices;
      // How far in the ground stands f high: the inverse of smoothstep.
      const into = 0.5 - Math.sin(Math.asin(1 - 2 * f) / 3);
      ctx.fillStyle = blend(c(C.iceDeep), c(C.iceFront), Math.pow(f, 0.6));
      ctx.beginPath();
      cols.forEach((k, i) => (i ? ctx.lineTo(k.x, topS[i]) : ctx.moveTo(k.x, topS[i])));
      for (let i = cols.length - 1; i >= 0; i--) ctx.lineTo(cols[i].x, Math.max(cols[i].n, cols[i].s - wall[i] * into) - high * f);
      ctx.closePath();
      ctx.fill();
    }
    // Streaks down the ice wall, so it reads as a wall; snow where it runs up gently.
    const xs = gl.outline.map((p) => p[0]);
    const ys = gl.outline.map((p) => p[1]);
    const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
    const [y0, y1] = [Math.min(...ys) - high, Math.max(...ys) + 40];
    ctx.save();
    ctx.clip(face);
    ctx.strokeStyle = c(C.iceDeep);
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let x = x0; x < x1; x += 26) {
      ctx.moveTo(x, y0);
      ctx.lineTo(x + 6, y1);
    }
    ctx.stroke();
    cols.forEach((k, i) => {
      const gentle = Math.min(1, Math.max(0, (wall[i] - (gl.wall ?? 34)) / 60));
      if (gentle <= 0) return;
      ctx.globalAlpha = gentle;
      ctx.fillStyle = c(C.hill);
      ctx.fillRect(k.x - cl.step / 2 - 0.5, topS[i] - 2, cl.step + 1, k.s - topS[i] + 4);
    });
    ctx.globalAlpha = 1;
    ctx.restore();

    const g = ctx.createLinearGradient(0, y0, 0, y1 - high);
    g.addColorStop(0, c(C.iceTop));
    g.addColorStop(1, c(C.ice));
    ctx.fillStyle = g;
    ctx.fill(body);
    ctx.strokeStyle = c(C.iceDeep);
    ctx.lineWidth = 4;
    ctx.stroke(body);
    ctx.save();
    ctx.clip(body);
    ctx.translate(0, -high);
    ctx.fillStyle = c(C.hill);
    ctx.fill(smooth(gl.cap));

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const crack of gl.cracks) {
      for (const [w, col, dy] of [[9, c(C.crack), 0], [3, `rgba(255,255,255,${0.5 + h * 0.4})`, -5]] as const) {
        ctx.strokeStyle = col;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(crack[0][0], crack[0][1] + dy);
        for (const p of crack.slice(1)) ctx.lineTo(p[0], p[1] + dy);
        ctx.stroke();
      }
    }
    // Shine on the ice.
    ctx.strokeStyle = `rgba(255,255,255,${0.35 + h * 0.45})`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let x = x0 + 60; x < x1; x += 170) {
      const y = (Math.min(...ys) + Math.max(...ys) + 40) / 2 + 30 + Math.sin(x) * 40;
      ctx.moveTo(x, y);
      ctx.lineTo(x + 46, y - 30);
      ctx.moveTo(x + 22, y + 14);
      ctx.lineTo(x + 46, y - 2);
    }
    ctx.stroke();
    ctx.restore();
    // The edge where the top meets the wall catches the light.
    ctx.strokeStyle = `rgba(255,255,255,${0.45 + h * 0.4})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    cols.forEach((k, i) => (i ? ctx.lineTo(k.x, topS[i] - 1) : ctx.moveTo(k.x, topS[i] - 1)));
    ctx.stroke();
  }

  // Sheets of bare, shiny ice.
  for (const s of r.ice ?? []) {
    if (!inView(s.x, s.y, s.rx)) continue;
    ctx.save();
    ctx.translate(s.x, s.y - lift(s.x, s.y));
    ctx.rotate(s.tilt ?? 0);
    ctx.fillStyle = c(C.sheet);
    ctx.strokeStyle = c(C.sheetEdge);
    ctx.lineWidth = 4;
    ellipse(ctx, 0, 0, s.rx, s.ry);
    ctx.fill();
    ctx.stroke();
    const shine = 0.4 + h * 0.4 + Math.sin(t * 1.3 + s.x) * 0.12;
    ctx.strokeStyle = `rgba(255,255,255,${shine})`;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-s.rx * 0.45, s.ry * 0.25);
    ctx.lineTo(-s.rx * 0.1, -s.ry * 0.4);
    ctx.moveTo(-s.rx * 0.15, s.ry * 0.35);
    ctx.lineTo(s.rx * 0.08, -s.ry * 0.05);
    ctx.stroke();
    ctx.restore();
  }

  // Rocks sticking out of the snow, with snow on top.
  for (const k of r.rocks ?? []) {
    if (!inView(k.x, k.y, k.r * 2)) continue;
    const { x, r: s } = k;
    const y = k.y - lift(k.x, k.y);
    ctx.fillStyle = c(C.shade);
    ellipse(ctx, x + s * 0.25, y + s * 0.35, s * 1.15, s * 0.5);
    ctx.fill();
    const rock = new Path2D();
    rock.moveTo(x - s, y + s * 0.2);
    rock.lineTo(x - s * 0.7, y - s * 0.55);
    rock.lineTo(x - s * 0.1, y - s * 0.9);
    rock.lineTo(x + s * 0.6, y - s * 0.6);
    rock.lineTo(x + s, y + s * 0.2);
    rock.closePath();
    ctx.fillStyle = c(C.rock);
    ctx.fill(rock);
    ctx.fillStyle = c(C.rockDark);
    ctx.beginPath();
    ctx.moveTo(x - s * 0.1, y - s * 0.9);
    ctx.lineTo(x + s * 0.6, y - s * 0.6);
    ctx.lineTo(x + s, y + s * 0.2);
    ctx.lineTo(x + s * 0.15, y + s * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = c(C.hill);
    ctx.beginPath();
    ctx.moveTo(x - s * 0.78, y - s * 0.45);
    ctx.lineTo(x - s * 0.1, y - s * 0.9);
    ctx.lineTo(x + s * 0.6, y - s * 0.6);
    ctx.quadraticCurveTo(x + s * 0.3, y - s * 0.35, x, y - s * 0.5);
    ctx.quadraticCurveTo(x - s * 0.4, y - s * 0.25, x - s * 0.78, y - s * 0.45);
    ctx.fill();
  }
  // The drifts at the foot of the mountains: as high as the ground they lie on (on the glacier: up on it).
  for (const d of r.drifts ?? []) {
    if (!inView(d.x, d.y, d.rx)) continue;
    ctx.save();
    ctx.translate(0, -lift(d.x, d.y));
    drawHill(ctx, d, c, h);
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Instead of grass tufts: little wind ripples in the snow, and now and then a glint, more of them
 * the healthier (and colder) the island is.
 */
export function drawSnowTufts(ctx: CanvasRenderingContext2D, tufts: [number, number][], colour: string, h: number, t: number, inView: View, lift: Lift = () => 0) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const [x, gy] of tufts) {
    if (!inView(x, gy, 20)) continue;
    const y = gy - lift(x, gy);
    ctx.moveTo(x - 12, y);
    ctx.quadraticCurveTo(x - 4, y - 6, x + 4, y - 1);
    ctx.moveTo(x - 4, y + 7);
    ctx.quadraticCurveTo(x + 4, y + 2, x + 12, y + 6);
  }
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  for (const [x, ground] of tufts) {
    const tw = Math.sin(t * 2.2 + x * 0.37 + ground * 0.11);
    if (tw < 0.55 || !inView(x, ground, 20)) continue;
    const y = ground - lift(x, ground);
    const s = (tw - 0.55) * 14 * h;
    if (s < 0.5) continue;
    const gx = x + 18;
    const gy = y - 10;
    ctx.beginPath();
    ctx.moveTo(gx, gy - s);
    ctx.lineTo(gx + s * 0.25, gy - s * 0.25);
    ctx.lineTo(gx + s, gy);
    ctx.lineTo(gx + s * 0.25, gy + s * 0.25);
    ctx.lineTo(gx, gy + s);
    ctx.lineTo(gx - s * 0.25, gy + s * 0.25);
    ctx.lineTo(gx - s, gy);
    ctx.lineTo(gx - s * 0.25, gy - s * 0.25);
    ctx.closePath();
    ctx.fill();
  }
}
