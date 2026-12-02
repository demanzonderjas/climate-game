import sharp from 'sharp';

const WHITE = [255, 255, 255];

/**
 * Finds a white sticker border: white (or white blended with the key colour) pixels that
 * hang directly on the background. Returns a mask of that ring, or null when the subject
 * has no such border.
 */
function stickerRing(data, w, h, isBg, near) {
  const n = w * h;
  const pale = (i) => data[i * 3] > 200 && data[i * 3 + 2] > 200 && data[i * 3 + 1] > 150;
  const white = (i) => Math.min(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]) > 205;

  // Walk inwards from the background, one pixel layer at a time.
  const depth = new Int32Array(n).fill(-1);
  let layer = [];
  for (let i = 0; i < n; i++) if (isBg[i]) depth[i] = 0;
  for (let i = 0; i < n; i++) {
    if (!isBg[i]) continue;
    const x = i % w;
    if ((x > 0 && !isBg[i - 1]) || (x < w - 1 && !isBg[i + 1]) || (i >= w && !isBg[i - w]) || (i < n - w && !isBg[i + w])) layer.push(i);
  }
  const SAMPLE = 5; // far enough in to be past the soft edge
  const MAX = Math.round(w * 0.045); // a border is never thicker than this
  let edge = 0;
  let edgeWhite = 0;
  const ring = new Uint8Array(n);
  // First pass: plain distance, to measure how white the edge is.
  const plain = depth.slice();
  let front = layer;
  for (let d = 1; d <= SAMPLE && front.length; d++) {
    const next = [];
    for (const i of front) {
      const x = i % w;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (j < 0 || j >= n || plain[j] >= 0) continue;
        plain[j] = d;
        next.push(j);
        if (d === SAMPLE) {
          edge++;
          if (white(j)) edgeWhite++;
        }
      }
    }
    front = next;
  }
  if (!edge || edgeWhite / edge < 0.6) return null;

  // Second pass: flood through the pale pixels only; the dark outline stops it.
  front = layer;
  let found = 0;
  for (let d = 1; d <= MAX && front.length; d++) {
    const next = [];
    for (const i of front) {
      const x = i % w;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (j < 0 || j >= n || depth[j] >= 0) continue;
        if (!(white(j) || (near[j] && pale(j)))) continue;
        depth[j] = d;
        ring[j] = 1;
        found++;
        next.push(j);
      }
    }
    front = next;
  }
  return found ? ring : null;
}

/** Removes the flat key-colour background and returns an RGBA image, trimmed unless `trim` is false. */
export async function cutOut(input, { trim = true } = {}) {
  const { data, info } = await sharp(input).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const n = w * h;

  // Background colour = median of the outer border.
  const border = [[], [], []];
  for (let x = 0; x < w; x++) for (const y of [0, 1, h - 2, h - 1]) for (let c = 0; c < 3; c++) border[c].push(data[(y * w + x) * 3 + c]);
  for (let y = 0; y < h; y++) for (const x of [0, 1, w - 2, w - 1]) for (let c = 0; c < 3; c++) border[c].push(data[(y * w + x) * 3 + c]);
  const bg = border.map((list) => list.sort((a, b) => a - b)[list.length >> 1]);

  const LOW = 70; // closer than this to the key colour = background
  const HIGH = 190; // edge pixels fade out between LOW and HIGH
  const dist = new Float32Array(n);
  const isBg = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const r = data[i * 3];
    const g = data[i * 3 + 1];
    const b = data[i * 3 + 2];
    const d = Math.hypot(r - bg[0], g - bg[1], b - bg[2]);
    dist[i] = d;
    // Close to the key colour, or a shaded/tinted version of it (glows, drop shadows).
    const magentaish = Math.min(r, b) - g > 90 && Math.abs(r - b) < 90;
    if (d < LOW || magentaish) isBg[i] = 1;
  }

  // Only pixels right next to the background may become semi-transparent,
  // so colours inside the drawing are never touched.
  const R = 2;
  const grow = (mask) => {
    const result = new Uint8Array(n);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!mask[y * w + x]) continue;
        for (let dy = -R; dy <= R; dy++) {
          for (let dx = -R; dx <= R; dx++) {
            const xx = x + dx;
            const yy = y + dy;
            if (xx >= 0 && yy >= 0 && xx < w && yy < h) result[yy * w + xx] = 1;
          }
        }
      }
    }
    return result;
  };
  const near = grow(isBg);

  // The model sometimes draws a white "sticker" border around the subject. If most of
  // the outer edge is white, that ring goes too, so the dark outline is the real edge.
  const ring = stickerRing(data, w, h, isBg, near);
  const nearRing = ring ? grow(ring) : null;
  const WHITE_LOW = 60;
  const WHITE_HIGH = 260;

  const out = Buffer.alloc(n * 4);
  let minX = w, minY = h, maxX = 0, maxY = 0;
  for (let i = 0; i < n; i++) {
    let alpha = 1;
    let key = bg;
    if (isBg[i] || ring?.[i]) alpha = 0;
    else if (nearRing?.[i]) {
      key = WHITE;
      const d = Math.hypot(255 - data[i * 3], 255 - data[i * 3 + 1], 255 - data[i * 3 + 2]);
      alpha = Math.min(1, Math.max(0, (d - WHITE_LOW) / (WHITE_HIGH - WHITE_LOW)));
    } else if (near[i]) alpha = Math.min(1, Math.max(0, (dist[i] - LOW) / (HIGH - LOW)));
    for (let c = 0; c < 3; c++) {
      const value = data[i * 3 + c];
      // Remove the key colour that bled into soft edge pixels.
      out[i * 4 + c] = alpha > 0 && alpha < 1 ? Math.min(255, Math.max(0, (value - (1 - alpha) * key[c]) / alpha)) : value;
    }
    out[i * 4 + 3] = Math.round(alpha * 255);
    if (alpha > 0.1) {
      const x = i % w;
      const y = (i - x) / w;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (maxX <= minX || maxY <= minY) throw new Error('nothing left after removing the background');

  if (!trim) return sharp(out, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
  return sharp(out, { raw: { width: w, height: h, channels: 4 } })
    .extract({ left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 })
    .png()
    .toBuffer();
}
