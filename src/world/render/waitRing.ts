// The wait ring: while something is being made (flour at the mill, bread in Anna's kitchen, meat in the
// slaughterhouse) a round card floats over the spot with a picture of what you will get in the middle and a
// ring round it that fills up, clockwise from the top. When it is full it gives a little hop.

import { INK } from '../draw';

/** Radius of the card in world pixels. */
export const WAIT_R = 34;
const TRACK = 'rgba(31,51,80,.14)';
const FILL = '#43b05c';
const FILL_DARK = '#2e8a45';

/**
 * Paints the ring at (x, y) (its middle). `k` is how far along (0-1), `age` the seconds since it appeared
 * (for popping in), `t` the clock (for the bob and the shine), `icon` the picture in the middle.
 */
export function drawWaitRing(
  ctx: CanvasRenderingContext2D,
  x: number, y: number,
  k: number, age: number, t: number,
  icon: HTMLImageElement | undefined,
  r = WAIT_R,
) {
  k = Math.max(0, Math.min(1, k));
  // Pops in with a little overshoot; a soft bob while it waits; a hop at the end.
  const q = Math.min(1, age / 0.35);
  const pop = q < 1 ? 1 - Math.pow(1 - q, 3) * Math.cos(q * 5) : 1;
  const end = k > 0.97 ? Math.sin(((k - 0.97) / 0.03) * Math.PI) * 0.12 : 0;
  const s = Math.max(0.01, pop) * (1 + end);
  const bob = Math.sin(t * 2.4) * 2.5;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(s, s);

  // The card: a little tail pointing down at the place, a soft shadow, white.
  ctx.fillStyle = 'rgba(20,40,60,.2)';
  ctx.beginPath();
  ctx.arc(0, 4, r + 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(-9, r - 4);
  ctx.lineTo(0, r + 11);
  ctx.lineTo(9, r - 4);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // The ring: an empty track, filled clockwise from the top, a bright bead at the front.
  const ring = r - 7;
  const w = 8;
  ctx.lineCap = 'round';
  ctx.lineWidth = w;
  ctx.strokeStyle = TRACK;
  ctx.beginPath();
  ctx.arc(0, 0, ring, 0, Math.PI * 2);
  ctx.stroke();
  const a0 = -Math.PI / 2;
  const a1 = a0 + k * Math.PI * 2;
  if (k > 0.005) {
    const g = ctx.createLinearGradient(0, -ring, 0, ring);
    g.addColorStop(0, FILL);
    g.addColorStop(1, FILL_DARK);
    ctx.strokeStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, ring, a0, a1);
    ctx.stroke();
    const glow = 0.6 + 0.4 * Math.sin(t * 8);
    ctx.fillStyle = `rgba(255,255,255,${0.75 * glow})`;
    ctx.beginPath();
    ctx.arc(Math.cos(a1) * ring, Math.sin(a1) * ring, w * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }

  // What you get, in the middle: a little bigger as the ring fills.
  if (icon?.naturalWidth) {
    const h = (r - w - 5) * 2 * (0.86 + 0.14 * k);
    const iw = (h * icon.naturalWidth) / icon.naturalHeight;
    const fit = Math.min(1, ((r - w - 4) * 2) / iw);
    ctx.drawImage(icon, (-iw * fit) / 2, (-h * fit) / 2, iw * fit, h * fit);
  } else {
    ctx.fillStyle = INK;
    ctx.globalAlpha = 0.3;
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
