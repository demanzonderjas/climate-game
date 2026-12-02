import { ellipse, mix } from './draw';
import type { P, Two } from './geo';

// The lie of the land on a cold island: a glacier, rolling snow hills, sheets of bare ice and rocks
// that poke through the snow. Everything is flat on the ground (you walk over it); light falls from
// the top left, so the shade lies to the bottom right. Every colour is [sick, healthy], like the theme.

type Hill = { x: number; y: number; rx: number; ry: number };

export type Relief = {
  /** The glacier: an outline (smoothed), with crevasses as lines across it. */
  glacier?: { outline: P[]; cap: P[]; cracks: P[][] };
  hills?: Hill[];
  /** Snow drifted against the foot of the mountains: like hills, but drawn over the glacier. */
  drifts?: Hill[];
  ice?: { x: number; y: number; rx: number; ry: number; tilt?: number }[];
  rocks?: { x: number; y: number; r: number }[];
};

const C = {
  shade: ['#9fabb2', '#bcd7ea'] as Two,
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

/** Draws the relief under paths and ponds; `h` is how healthy the island is (0-1), `t` the time. */
export function drawRelief(ctx: CanvasRenderingContext2D, r: Relief, h: number, t: number, inView: View) {
  const c = (two: Two) => mix(two[0], two[1], h);
  ctx.save();

  for (const hl of r.hills ?? []) if (inView(hl.x, hl.y, Math.max(hl.rx, hl.ry))) drawHill(ctx, hl, c, h);

  // The glacier: a cliff of blue ice in front, the ice on top, snow higher up, and crevasses.
  const gl = r.glacier;
  if (gl) {
    const front = smooth(gl.outline, 0, 34);
    const body = smooth(gl.outline);
    ctx.fillStyle = c(C.shade);
    ctx.fill(smooth(gl.outline, 16, 48));
    ctx.fillStyle = c(C.iceFront);
    ctx.fill(front);
    // Streaks down the ice cliff, so it reads as a wall.
    ctx.save();
    ctx.clip(front);
    ctx.strokeStyle = c(C.iceDeep);
    ctx.lineWidth = 5;
    const xs = gl.outline.map((p) => p[0]);
    const ys = gl.outline.map((p) => p[1]);
    const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
    const [y0, y1] = [Math.min(...ys), Math.max(...ys) + 40];
    ctx.beginPath();
    for (let x = x0; x < x1; x += 26) {
      ctx.moveTo(x, y0);
      ctx.lineTo(x + 6, y1);
    }
    ctx.stroke();
    ctx.restore();

    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, c(C.iceTop));
    g.addColorStop(1, c(C.ice));
    ctx.fillStyle = g;
    ctx.fill(body);
    ctx.strokeStyle = c(C.iceDeep);
    ctx.lineWidth = 4;
    ctx.stroke(body);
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
    ctx.save();
    ctx.clip(body);
    ctx.beginPath();
    for (let x = x0 + 60; x < x1; x += 170) {
      const y = (y0 + y1) / 2 + 30 + Math.sin(x) * 40;
      ctx.moveTo(x, y);
      ctx.lineTo(x + 46, y - 30);
      ctx.moveTo(x + 22, y + 14);
      ctx.lineTo(x + 46, y - 2);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Sheets of bare, shiny ice.
  for (const s of r.ice ?? []) {
    if (!inView(s.x, s.y, s.rx)) continue;
    ctx.save();
    ctx.translate(s.x, s.y);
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
    const { x, y, r: s } = k;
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
  for (const d of r.drifts ?? []) if (inView(d.x, d.y, d.rx)) drawHill(ctx, d, c, h);
  ctx.restore();
}

/**
 * Instead of grass tufts: little wind ripples in the snow, and now and then a glint, more of them
 * the healthier (and colder) the island is.
 */
export function drawSnowTufts(ctx: CanvasRenderingContext2D, tufts: [number, number][], colour: string, h: number, t: number, inView: View) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const [x, y] of tufts) {
    if (!inView(x, y, 20)) continue;
    ctx.moveTo(x - 12, y);
    ctx.quadraticCurveTo(x - 4, y - 6, x + 4, y - 1);
    ctx.moveTo(x - 4, y + 7);
    ctx.quadraticCurveTo(x + 4, y + 2, x + 12, y + 6);
  }
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  for (const [x, y] of tufts) {
    const tw = Math.sin(t * 2.2 + x * 0.37 + y * 0.11);
    if (tw < 0.55 || !inView(x, y, 20)) continue;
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
