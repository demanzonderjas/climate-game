// Painting the parts of a frame that need nothing of the engine but what they are given: the ground, the paths
// and ponds, the little signs over things, the joystick. Engine.draw calls them in the right order; they keep
// no state and change nothing in the game.

import { drawArrow, ellipse, INK, mix } from '../draw';
import type { Geo } from '../geo';
import { KID } from '../sizes';
import { drawRelief, drawSnowTufts } from '../relief';
import { drawRise, type Rise } from '../rise';

export type InView = (x: number, y: number, pad?: number) => boolean;
type Theme = Geo['theme'];
const FONT = "'Fredoka Variable', sans-serif";

/** The colour of a pair (sick, healthy) at health `h` (0-1). */
export const tone = (two: [string, string], h: number) => mix(two[0], two[1], h);

/**
 * The land: the surf round the beach, an ice shelf under it, sand and grass, the coloured patches, raised
 * ground, the relief (a glacier, ridges), and the tufts of grass or snow.
 */
export function drawLand(
  ctx: CanvasRenderingContext2D,
  g: Geo,
  shape: { sand: Path2D; grass: Path2D; tufts: [number, number][]; rises: (Rise & { colour: [string, string]; shade?: [string, string] })[] },
  h: number,
  t: number,
  inView: InView,
  lift: (x: number, y: number) => number,
) {
  const th = g.theme;
  const c = (two: [string, string]) => tone(two, h);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = `rgba(255,255,255,${0.2 + h * 0.2})`;
  ctx.lineWidth = 46 + Math.sin(t * 1.4) * 8;
  ctx.stroke(shape.sand);
  ctx.strokeStyle = `rgba(255,255,255,${0.3 + h * 0.3})`;
  ctx.lineWidth = 16 + Math.sin(t * 1.4 + 1) * 5;
  ctx.stroke(shape.sand);
  if (th.shelf) {
    // An ice shelf: the land stands on a blue wall of ice.
    ctx.save();
    ctx.fillStyle = mix(c(th.shelf), '#ffffff', 0.35);
    ctx.translate(0, 30);
    ctx.fill(shape.sand);
    ctx.fillStyle = c(th.shelf);
    ctx.translate(0, -12);
    ctx.fill(shape.sand);
    ctx.restore();
  }
  ctx.fillStyle = c(th.sand);
  ctx.fill(shape.sand);
  ctx.fillStyle = c(th.grass);
  ctx.fill(shape.grass);
  ctx.strokeStyle = c(th.grassEdge);
  ctx.lineWidth = 5;
  ctx.stroke(shape.grass);

  for (const patch of g.patches) {
    if (patch.rise) continue;
    ctx.fillStyle = c(patch.colour);
    ellipse(ctx, patch.x, patch.y, patch.rx, patch.ry);
    ctx.fill();
  }
  // Raised ground (a terp, a mound, a snow hill): over the flat patches, so it can stand on one.
  for (const r of shape.rises) if (inView(r.x, r.y, r.rx + 20)) drawRise(ctx, r, c(r.colour), r.shade && c(r.shade));

  if (g.relief) drawRelief(ctx, g.relief, h, t, inView, lift);

  if (th.snow) drawSnowTufts(ctx, shape.tufts, c(th.tuft), h, t, inView, lift);
  else {
    ctx.strokeStyle = c(th.tuft);
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const [x, y] of shape.tufts) {
      if (!inView(x, y, 20)) continue;
      const up = lift(x, y);
      ctx.moveTo(x - 5, y - 6 - up);
      ctx.lineTo(x, y - up);
      ctx.lineTo(x + 5, y - 7 - up);
    }
    ctx.stroke();
  }
}

/** Paths, and the narrow lanes to the doors: all the edges first, so where a lane meets a path they run into each other. */
export function drawRoads(ctx: CanvasRenderingContext2D, g: Geo, h: number) {
  const th: Theme = g.theme;
  const roads = [...g.paths.map((path) => ({ path, w: 0 })), ...(g.lanes ?? []).map((path) => ({ path, w: 14 }))];
  for (const [width, colour] of [[50, tone(th.pathEdge, h)], [40, tone(th.path, h)]] as const) {
    ctx.strokeStyle = colour;
    for (const { path, w } of roads) {
      ctx.lineWidth = width - w;
      ctx.beginPath();
      ctx.moveTo(path[0][0], path[0][1]);
      for (let i = 1; i < path.length - 1; i++) {
        const mx = (path[i][0] + path[i + 1][0]) / 2;
        const my = (path[i][1] + path[i + 1][1]) / 2;
        ctx.quadraticCurveTo(path[i][0], path[i][1], mx, my);
      }
      const end = path[path.length - 1];
      ctx.lineTo(end[0], end[1]);
      ctx.stroke();
    }
  }
}

/** The ponds, with a glint on the water. */
export function drawPonds(ctx: CanvasRenderingContext2D, g: Geo, h: number, t: number) {
  const th: Theme = g.theme;
  for (const pond of g.ponds) {
    ctx.lineWidth = 7;
    ctx.strokeStyle = tone(th.pondEdge, h);
    ellipse(ctx, pond.x, pond.y, pond.rx, pond.ry);
    ctx.fillStyle = tone(th.pond, h);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${0.25 + h * 0.35})`;
    ctx.lineWidth = 4;
    const k = pond.rx / 140;
    for (const [ox, oy, r] of [[-50, -20, 26], [40, 18, 20], [70, -30, 14]]) {
      ctx.beginPath();
      ctx.arc(pond.x + ox * k + Math.sin(t + ox) * 4, pond.y + oy * k, r * k, Math.PI * 1.1, Math.PI * 1.7);
      ctx.stroke();
    }
  }
}

/** Where to fill the watering can: a bright circle on the water, with ripples running out of it. */
export function drawFillSpot(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  for (const shift of [0, 0.5]) {
    const q = (t * 0.8 + shift) % 1;
    ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - q)})`;
    ctx.lineWidth = 3;
    ellipse(ctx, x, y, 30 + q * 26, 13 + q * 11);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ellipse(ctx, x, y, 30, 13);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.stroke();
}

/** A red "!" over something new (a building not yet visited, an animal not yet met). */
export function drawBang(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, line: number) {
  ctx.font = `700 ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = line;
  ctx.strokeStyle = '#fff';
  ctx.fillStyle = '#ff6b5e';
  ctx.strokeText('!', x, y);
  ctx.fillText('!', x, y);
}

/** Just sown: a patch of turned earth with little seeds in it. */
export function drawSown(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = '#8a5a36';
  ellipse(ctx, x, y, 15, 6);
  ctx.fill();
  ctx.fillStyle = '#f3e3b0';
  for (let d = 0; d < 3; d++) {
    ellipse(ctx, x - 7 + d * 7, y - (d % 2) * 2.5, 2.2, 1.6);
    ctx.fill();
  }
}

/** An animal's name over its head, with a little point under it, so it is clear whose name it is. */
export function drawNameTag(ctx: CanvasRenderingContext2D, label: string, x: number, ly: number, alpha: number) {
  ctx.globalAlpha = alpha;
  ctx.font = `600 16px ${FONT}`;
  const lw = ctx.measureText(label).width + 20;
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x - lw / 2, ly - 13, lw, 26, 13);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 6, ly + 12);
  ctx.lineTo(x, ly + 19);
  ctx.lineTo(x + 6, ly + 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(x - 5, ly + 11, 10, 3.2);
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, ly + 1);
  ctx.globalAlpha = 1;
}

/** The number of a "+1" floating up from a good deed (the leaf beside it is a picture: Engine.draw). */
export function drawPlusText(ctx: CanvasRenderingContext2D, n: number, x: number, y: number) {
  ctx.font = `700 26px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#fff';
  ctx.fillStyle = '#2f9e4f';
  ctx.strokeText(`+${n}`, x, y);
  ctx.fillText(`+${n}`, x, y);
}

/** A sparkle: a little spinning star that shrinks as it falls. */
export function drawSpark(ctx: CanvasRenderingContext2D, k: { x: number; y: number; age: number; life: number; colour: string }) {
  const q = 1 - k.age / k.life;
  ctx.fillStyle = k.colour;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.save();
  ctx.translate(k.x, k.y);
  ctx.rotate(k.age * 6);
  ctx.beginPath();
  const r = 7 * q + 2;
  for (let i = 0; i < 8; i++) {
    const rr = i % 2 ? r * 0.42 : r;
    ctx.lineTo(Math.cos((i * Math.PI) / 4) * rr, Math.sin((i * Math.PI) / 4) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/**
 * The yellow arrow: above the goal when it is on screen; when it is not, it circles the kid, pointing the way
 * (at the screen edge it would hide behind the menus and buttons). In world space.
 */
export function drawGoalArrow(
  ctx: CanvasRenderingContext2D,
  goal: { x: number; y: number; h: number; wide?: boolean },
  kid: { x: number; y: number },
  view: { x: number; y: number; zoom: number; vw: number; vh: number },
  t: number,
) {
  const bounce = Math.sin(t * 5) * 5;
  const z = view.zoom;
  const sx = (goal.x - view.x) * z;
  const sy = (goal.y - view.y) * z;
  const margin = 46;
  const onScreen = sx > margin && sx < view.vw - margin && sy - goal.h * z > 150 && sy < view.vh - 60;
  if (onScreen) {
    // A whole group (the bins) gets no arrow on top: it would look like "drop it here".
    if (!goal.wide) drawArrow(ctx, goal.x, goal.y - goal.h - 20 + bounce, Math.PI / 2, 1.1);
    return;
  }
  const ky = kid.y - KID / 2;
  const angle = Math.atan2(goal.y - goal.h / 2 - ky, goal.x - kid.x);
  const reach = KID * 0.8 + bounce * 0.6;
  drawArrow(ctx, kid.x + Math.cos(angle) * reach, ky + Math.sin(angle) * reach, angle, 0.7);
}

/** The joystick while a finger drags it, in screen space. */
export function drawJoystick(ctx: CanvasRenderingContext2D, j: { x: number; y: number; ox: number; oy: number }) {
  const jx = j.x - j.ox;
  const jy = j.y - j.oy;
  const len = Math.hypot(jx, jy) || 1;
  const reach = Math.min(44, len);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,255,255,.75)';
  ctx.fillStyle = 'rgba(255,255,255,.22)';
  ellipse(ctx, j.ox, j.oy, 54, 54);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  ellipse(ctx, j.ox + (jx / len) * reach, j.oy + (jy / len) * reach, 24, 24);
  ctx.fill();
}

/**
 * How a held thing moves in the hands while it is used (`kind` of the animation, `q` how far along, 0-1),
 * else how a long tool is held. Turns the canvas; the caller draws the thing after.
 */
export function holdPose(ctx: CanvasRenderingContext2D, kind: string | undefined, q: number, long: boolean) {
  if (kind === 'dig') {
    // Two quick scoops: the blade goes forward and down into the hole.
    const down = Math.abs(Math.sin(q * Math.PI * 2));
    ctx.translate(6 + down * 5, down * 9);
    ctx.rotate(-down * 0.75);
  } else if (kind === 'pour') {
    ctx.translate(6, -5);
    ctx.rotate(Math.min(1, q * 5) * 0.8);
  } else if (kind === 'dip') {
    const dip = Math.sin(Math.PI * q);
    ctx.translate(4, dip * 15);
    ctx.rotate(dip * 0.6);
  } else if (kind === 'shake') {
    // Tipped forward over the ground with its opening down, wiggling quickly: shaking seeds out of a bag.
    ctx.translate(9, -6);
    ctx.rotate(Math.min(1, q * 6) * 0.95 + Math.sin(q * Math.PI * 12) * 0.16);
  } else if (kind === 'turn') {
    ctx.translate(8, -4);
    ctx.rotate(Math.sin(q * Math.PI * 3) * 0.9);
  } else if (long) {
    ctx.translate(8, 0);
    ctx.rotate(0.12);
  }
}
