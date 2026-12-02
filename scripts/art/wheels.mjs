// Cuts the wheels out of a vehicle seen from the side, so the game can draw them turning.
//
//   node scripts/art/wheels.mjs trekker --steer=180,80,240,136
//
// Finds the wheels by their grey hubs, measures each wheel down to the ground, and writes
// public/art/<id>-body.webp: the picture without the wheels, but with whatever lies in front of
// them (red mudguards and their outline). Prints where the wheels are, as parts of the picture's
// size, for the game to put a turning wheel picture there.

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const id = process.argv[2] ?? 'trekker';
const src = path.join(ROOT, 'public/art', `${id}.webp`);
const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: w, height: h } = info;
const at = (x, y) => (y * w + x) * 4;

// Grey hub pixels: light, without colour.
const grey = new Uint8Array(w * h);
for (let i = 0; i < w * h; i++) {
  const [r, g, b, a] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2], data[i * 4 + 3]];
  grey[i] = a > 200 && Math.max(r, g, b) - Math.min(r, g, b) < 18 && r > 110 && r < 215 ? 1 : 0;
}
// Its connected areas, biggest first.
const label = new Int32Array(w * h).fill(-1);
const blobs = [];
for (let s = 0; s < w * h; s++) {
  if (!grey[s] || label[s] >= 0) continue;
  const stack = [s];
  label[s] = blobs.length;
  let n = 0, sx = 0, sy = 0;
  while (stack.length) {
    const i = stack.pop();
    const x = i % w, y = (i - x) / w;
    n++; sx += x; sy += y;
    for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
      if (j >= 0 && j < w * h && grey[j] && label[j] < 0) { label[j] = blobs.length; stack.push(j); }
    }
  }
  blobs.push({ n, x: sx / n, y: sy / n });
}
// The hubs sit low in the picture; the exhaust pipe (also grey) sits high.
const hubs = blobs.filter((b) => b.y > h * 0.45 && b.n > 60).sort((a, b) => b.n - a.n).slice(0, 2);
const wheels = hubs.map((hub) => {
  // From the middle of the hub straight down to where the tyre ends.
  let y = Math.round(hub.y);
  while (y < h - 1 && data[at(Math.round(hub.x), y + 1) + 3] > 128) y++;
  return { x: hub.x, y: hub.y, r: y - hub.y };
});

// The body: everything but the wheels. Red in front of a wheel (the mudguard) stays, with its outline.
const red = (i) => data[i * 4 + 3] > 0 && data[i * 4] > 150 && data[i * 4 + 1] < 120 && data[i * 4 + 2] < 120;
const out = Buffer.from(data);
for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (!wheels.some((c) => Math.hypot(x - c.x, y - c.y) <= c.r + 2)) continue;
    if (red(i)) continue;
    // The mudguard's outline is navy; the tyre is grey-black, so that goes.
    const navy = data[i * 4 + 2] - data[i * 4] > 25;
    let nearRed = false;
    if (navy) for (let dy = -2; dy <= 2 && !nearRed; dy++) for (let dx = -2; dx <= 2 && !nearRed; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && yy >= 0 && xx < w && yy < h && red(yy * w + xx)) nearRed = true;
    }
    if (!nearRed) out[i * 4 + 3] = 0;
  }
}
// `--steer=x0,y0,x1,y1` (pixels of the picture): the steering wheel and its column go into a picture of
// their own, so the game can raise the wheel to the driver's hands. Red (the bonnet) stays in the body.
const steerArg = process.argv.find((a) => a.startsWith('--steer='));
if (steerArg) {
  const [x0, y0, x1, y1] = steerArg.slice(8).split(',').map(Number);
  const sw = x1 - x0 + 1, sh = y1 - y0 + 1;
  const steer = Buffer.alloc(sw * sh * 4);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const i = y * w + x;
      if (red(i) || out[i * 4 + 3] === 0) continue;
      out.copy(steer, ((y - y0) * sw + (x - x0)) * 4, i * 4, i * 4 + 4);
      out[i * 4 + 3] = 0;
    }
  }
  await sharp(steer, { raw: { width: sw, height: sh, channels: 4 } }).webp({ quality: 90, alphaQuality: 95 }).toFile(path.join(ROOT, 'public/art', `${id}-steer.webp`));
  console.log('steer', JSON.stringify({ x: +(x0 / w).toFixed(4), y: +(y0 / h).toFixed(4), w: +(sw / w).toFixed(4), h: +(sh / h).toFixed(4) }));
}
await sharp(out, { raw: { width: w, height: h, channels: 4 } }).webp({ quality: 88, alphaQuality: 90 }).toFile(path.join(ROOT, 'public/art', `${id}-body.webp`));
console.log(JSON.stringify(wheels.sort((a, b) => a.x - b.x).map((c) => ({ x: +(c.x / w).toFixed(4), y: +(c.y / h).toFixed(4), r: +(c.r / h).toFixed(4) }))));
